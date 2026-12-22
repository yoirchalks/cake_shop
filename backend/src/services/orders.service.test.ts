import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DateTime } from 'luxon';

const prismaMock = vi.hoisted(() => ({
  user: { findUniqueOrThrow: vi.fn() },
  cakeProduct: { findMany: vi.fn() },
  deliveryStreet: { findFirst: vi.fn() },
  order: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
}));
const envMock = vi.hoisted(() => ({
  env: { DELIVERY_FEE_NIS: 25, PICKUP_ADDRESS_EN: 'Somewhere', PICKUP_ADDRESS_HE: 'איפשהו', PICKUP_HOURS_EN: '', PICKUP_HOURS_HE: '' },
}));

vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));
vi.mock('../config/env.js', () => envMock);

const ordersService = await import('./orders.service.js');

const now = DateTime.fromISO('2026-12-21T10:00:00', { zone: 'Asia/Jerusalem' }).toJSDate();
const guest = { userId: null, guestEmail: 'dana@example.com' };
const product = { id: 'p1', nameEn: 'Chocolate', nameHe: 'שוקולד', fixedSize: '20 cm', priceNis: 185, active: true };

function input(overrides: Record<string, unknown> = {}) {
  return {
    items: [
      { productId: 'p1', quantity: 1 },
      { productId: 'p1', quantity: 1 },
    ],
    friday: '2026-12-25',
    fulfillment: { method: 'delivery' as const, streetId: 's1', houseNumber: '12' },
    contactName: 'Dana',
    contactPhone: '050-0000000',
    ...overrides,
  };
}

describe('order creation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.cakeProduct.findMany.mockResolvedValue([product]);
    prismaMock.deliveryStreet.findFirst.mockResolvedValue({ id: 's1', nameEn: 'HaRav Kook', nameHe: 'הרב קוק', active: true });
    prismaMock.order.create.mockImplementation(({ data }) =>
      Promise.resolve({ ...data, id: 'o1', userId: null, items: data.items.create, user: null, status: 'awaiting_payment', paymentStatus: 'awaiting_payment', paidAt: null, createdAt: now }),
    );
  });

  it('prices from the database, merges duplicate lines, and adds the delivery fee', async () => {
    const order = await ordersService.create(guest, input(), now);
    expect(order.items).toEqual([expect.objectContaining({ unitPriceNis: 185, quantity: 2, lineTotalNis: 370 })]);
    expect(order).toMatchObject({ subtotalNis: 370, deliveryFeeNis: 25, totalNis: 395 });
    expect(order.fulfillment.delivery?.street).toEqual({ en: 'HaRav Kook', he: 'הרב קוק' });
  });

  it('rejects a Friday whose Wednesday cutoff has passed', async () => {
    const afterCutoff = DateTime.fromISO('2026-12-24T00:00:00', { zone: 'Asia/Jerusalem' }).toJSDate();
    await expect(ordersService.create(guest, input(), afterCutoff)).rejects.toMatchObject({ code: 'FRIDAY_UNAVAILABLE' });
    expect(prismaMock.order.create).not.toHaveBeenCalled();
  });

  it('rejects delivery to a street outside the Gilo list', async () => {
    prismaMock.deliveryStreet.findFirst.mockResolvedValue(null);
    await expect(ordersService.create(guest, input(), now)).rejects.toMatchObject({ code: 'OUTSIDE_DELIVERY_AREA' });
  });

  it('rejects inactive or unknown cakes', async () => {
    prismaMock.cakeProduct.findMany.mockResolvedValue([]);
    await expect(ordersService.create(guest, input(), now)).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });

  it('requires contact details for guests', async () => {
    await expect(ordersService.create(guest, input({ contactPhone: undefined }), now)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('does not charge a delivery fee for pickup', async () => {
    const order = await ordersService.create(guest, input({ fulfillment: { method: 'pickup' } }), now);
    expect(order).toMatchObject({ deliveryFeeNis: 0, totalNis: 370 });
  });
});

describe('customer order changes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('drops an open PayPal payment when the fulfillment change could alter the total', async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: 'o1',
      userId: null,
      guestEmail: 'dana@example.com',
      status: 'awaiting_payment',
      paymentStatus: 'awaiting_payment',
      selectedFriday: new Date('2026-12-25T00:00:00Z'),
      items: [{ unitPriceNis: 185, quantity: 1 }],
    });
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(ordersService.update(guest, 'o1', { fulfillment: { method: 'pickup' } }, now)).rejects.toMatchObject({
      code: 'ORDER_LOCKED',
    });
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalNis: 185, paypalOrderId: null }) }),
    );
  });
});

describe('customer cancellation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('only cancels unpaid orders', async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: 'o1', userId: null, guestEmail: 'dana@example.com', status: 'confirmed' });
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(ordersService.cancel(guest, 'o1')).rejects.toMatchObject({ code: 'ORDER_LOCKED' });
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', status: { in: ['awaiting_payment'] }, paymentStatus: { not: 'approved' } },
      data: { status: 'cancelled' },
    });
  });
});
