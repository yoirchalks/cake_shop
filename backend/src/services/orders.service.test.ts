import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DateTime } from 'luxon';

const prismaMock = vi.hoisted(() => {
  const mock = {
    user: { findUniqueOrThrow: vi.fn() },
    cakeProduct: { findMany: vi.fn(), updateMany: vi.fn() },
    deliveryStreet: { findFirst: vi.fn() },
    order: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  mock.$transaction.mockImplementation((run: (tx: typeof mock) => unknown) => run(mock));
  return mock;
});
const envMock = vi.hoisted(() => ({
  env: { DELIVERY_FEE_NIS: 25, PICKUP_ADDRESS_EN: 'Somewhere', PICKUP_ADDRESS_HE: 'איפשהו', PICKUP_HOURS_EN: '', PICKUP_HOURS_HE: '' },
}));

vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));
vi.mock('../config/env.js', () => envMock);
const sendOrderConfirmation = vi.hoisted(() => vi.fn());
const sendPaymentPending = vi.hoisted(() => vi.fn());
vi.mock('./orderEmails.service.js', () => ({ sendOrderConfirmation, sendPaymentPending }));

const ordersService = await import('./orders.service.js');

const now = DateTime.fromISO('2026-12-21T10:00:00', { zone: 'Asia/Jerusalem' }).toJSDate();
const guest = { userId: null, guestEmail: 'dana@example.com' };
const product = { id: 'p1', nameEn: 'Chocolate', nameHe: 'שוקולד', fixedSize: '20 cm', priceNis: 185, active: true, freezerStock: 3 };

function input(overrides: Record<string, unknown> = {}) {
  return {
    items: [
      { productId: 'p1', quantity: 1, fromFreezer: false },
      { productId: 'p1', quantity: 1, fromFreezer: false },
    ],
    friday: '2026-12-25',
    fulfillment: { method: 'delivery' as const, streetId: 's1', houseNumber: '12' },
    contactName: 'Dana',
    contactPhone: '050-0000000',
    paymentMethod: 'paypal' as const,
    ...overrides,
  };
}

describe('order creation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendOrderConfirmation.mockResolvedValue(undefined);
    sendPaymentPending.mockResolvedValue(undefined);
    prismaMock.cakeProduct.findMany.mockResolvedValue([product]);
    prismaMock.deliveryStreet.findFirst.mockResolvedValue({ id: 's1', nameEn: 'HaRav Kook', nameHe: 'הרב קוק', active: true });
    prismaMock.order.create.mockImplementation(({ data }) =>
      Promise.resolve({ ...data, id: 'o1', userId: null, items: data.items.create, user: null, paymentStatus: 'awaiting_payment', paidAt: null, createdAt: now }),
    );
  });

  it('prices from the database, merges duplicate lines, and adds the delivery fee', async () => {
    const order = await ordersService.create(guest, input(), now);
    expect(order.items).toEqual([expect.objectContaining({ unitPriceNis: 185, quantity: 2, lineTotalNis: 370 })]);
    expect(order).toMatchObject({ subtotalNis: 370, deliveryFeeNis: 25, totalNis: 395 });
    expect(order.fulfillment.delivery?.street).toEqual({ en: 'HaRav Kook', he: 'הרב קוק' });
  });

  it('takes frozen cakes from the freezer at 17% off, apart from freshly baked ones', async () => {
    prismaMock.cakeProduct.updateMany.mockResolvedValue({ count: 1 });
    const items = [
      { productId: 'p1', quantity: 2, fromFreezer: true },
      { productId: 'p1', quantity: 1, fromFreezer: false },
    ];
    const order = await ordersService.create(guest, input({ items }), now);
    expect(order.items).toEqual([
      expect.objectContaining({ unitPriceNis: 154, quantity: 2, lineTotalNis: 308, fromFreezer: true }),
      expect.objectContaining({ unitPriceNis: 185, quantity: 1, lineTotalNis: 185, fromFreezer: false }),
    ]);
    expect(order).toMatchObject({ subtotalNis: 493, totalNis: 518 });
    expect(prismaMock.cakeProduct.updateMany).toHaveBeenCalledTimes(1);
    expect(prismaMock.cakeProduct.updateMany).toHaveBeenCalledWith({
      where: { id: 'p1', freezerStock: { gte: 2 } },
      data: { freezerStock: { decrement: 2 } },
    });
  });

  it('refuses more frozen cakes than the freezer holds', async () => {
    prismaMock.cakeProduct.updateMany.mockResolvedValue({ count: 0 });
    const items = [{ productId: 'p1', quantity: 4, fromFreezer: true }];
    await expect(ordersService.create(guest, input({ items }), now)).rejects.toMatchObject({ code: 'FREEZER_SOLD_OUT' });
    expect(prismaMock.order.create).not.toHaveBeenCalled();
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

  it('leaves a PayPal order awaiting payment and emails a link to pay it', async () => {
    const order = await ordersService.create(guest, input(), now);
    expect(order).toMatchObject({ status: 'awaiting_payment', paymentMethod: 'paypal', paymentStatus: 'awaiting_payment' });
    expect(sendPaymentPending).toHaveBeenCalledWith(order);
    expect(sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it('confirms a cash order at once, with payment still due, and emails the customer', async () => {
    const order = await ordersService.create(guest, input({ paymentMethod: 'cash' }), now);
    expect(order).toMatchObject({ status: 'confirmed', paymentMethod: 'cash', paymentStatus: 'awaiting_payment', paidAt: null });
    expect(sendOrderConfirmation).toHaveBeenCalledWith(order);
    expect(sendPaymentPending).not.toHaveBeenCalled();
  });

  it('keeps a cash order when its confirmation email fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    sendOrderConfirmation.mockRejectedValue(new Error('mail down'));
    await expect(ordersService.create(guest, input({ paymentMethod: 'cash' }), now)).resolves.toMatchObject({ status: 'confirmed' });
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

  it('lets an unpaid cash order change fulfillment but not a paid one', async () => {
    const cashOrder = {
      id: 'o1',
      userId: null,
      guestEmail: 'dana@example.com',
      status: 'confirmed',
      paymentMethod: 'cash',
      paymentStatus: 'awaiting_payment',
      selectedFriday: new Date('2026-12-25T00:00:00Z'),
      items: [{ unitPriceNis: 185, quantity: 1 }],
      user: null,
      fulfillmentMethod: 'delivery',
      preferredLocale: 'en',
      paidAt: null,
      createdAt: now,
    };
    prismaMock.order.findUnique.mockResolvedValue(cashOrder);
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    await ordersService.update(guest, 'o1', { fulfillment: { method: 'pickup' } }, now);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'o1', status: 'confirmed', paymentStatus: 'awaiting_payment' } }),
    );

    prismaMock.order.updateMany.mockClear();
    prismaMock.order.findUnique.mockResolvedValue({ ...cashOrder, paymentStatus: 'approved' });
    await expect(ordersService.update(guest, 'o1', { fulfillment: { method: 'pickup' } }, now)).rejects.toMatchObject({
      code: 'ORDER_LOCKED',
    });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });
});
