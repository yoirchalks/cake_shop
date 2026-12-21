import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DateTime } from 'luxon';

const prismaMock = vi.hoisted(() => ({
  order: { findUnique: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
}));
const envMock = vi.hoisted(() => ({ env: { MOCK_PAYMENTS_ENABLED: true } }));
const sendOrderConfirmation = vi.hoisted(() => vi.fn());

vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));
vi.mock('../config/env.js', () => envMock);
vi.mock('./orderEmails.service.js', () => ({ sendOrderConfirmation }));

const { mockPay } = await import('./payments.service.js');
const { mockPaymentSchema } = await import('../vals/order.js');

const beforeCutoff = DateTime.fromISO('2026-12-23T23:59:00', { zone: 'Asia/Jerusalem' }).toJSDate();
const afterCutoff = DateTime.fromISO('2026-12-24T00:00:01', { zone: 'Asia/Jerusalem' }).toJSDate();
const guest = { userId: null, guestEmail: 'dana@example.com' };

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 'o1',
    userId: null,
    guestEmail: 'dana@example.com',
    status: 'awaiting_payment',
    paymentStatus: 'awaiting_payment',
    selectedFriday: new Date('2026-12-25T00:00:00Z'),
    fulfillmentMethod: 'pickup',
    contactName: 'Dana',
    contactPhone: '050-0000000',
    preferredLocale: 'en',
    items: [],
    user: null,
    subtotalNis: 185,
    deliveryFeeNis: 0,
    totalNis: 185,
    paidAt: null,
    createdAt: new Date('2026-12-21T08:00:00Z'),
    ...overrides,
  };
}

describe('mock payment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    envMock.env.MOCK_PAYMENTS_ENABLED = true;
    prismaMock.order.findUnique.mockResolvedValue(order());
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.order.findUniqueOrThrow.mockResolvedValue(order());
    sendOrderConfirmation.mockResolvedValue(undefined);
  });

  it('approves payment and confirms the order on success', async () => {
    await mockPay(guest, 'o1', { outcome: 'success' }, beforeCutoff);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', status: 'awaiting_payment', paymentStatus: { in: ['awaiting_payment', 'failed'] } },
      data: { paymentStatus: 'approved', status: 'confirmed', paidAt: beforeCutoff },
    });
    expect(sendOrderConfirmation).toHaveBeenCalledOnce();
  });

  it('marks a failure without confirming, and allows a retry', async () => {
    await mockPay(guest, 'o1', { outcome: 'failure' }, beforeCutoff);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { paymentStatus: 'failed' } }));
    expect(sendOrderConfirmation).not.toHaveBeenCalled();

    prismaMock.order.findUnique.mockResolvedValue(order({ paymentStatus: 'failed' }));
    await mockPay(guest, 'o1', { outcome: 'success' }, beforeCutoff);
    expect(prismaMock.order.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ paymentStatus: 'approved' }) }),
    );
  });

  it('refuses to pay after the Friday cutoff', async () => {
    await expect(mockPay(guest, 'o1', { outcome: 'success' }, afterCutoff)).rejects.toMatchObject({ code: 'CUTOFF_PASSED' });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('refuses an already approved or cancelled order', async () => {
    prismaMock.order.findUnique.mockResolvedValue(order({ status: 'confirmed', paymentStatus: 'approved' }));
    await expect(mockPay(guest, 'o1', { outcome: 'success' }, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
    prismaMock.order.findUnique.mockResolvedValue(order({ status: 'cancelled' }));
    await expect(mockPay(guest, 'o1', { outcome: 'success' }, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
  });

  it('rejects a concurrent double submit', async () => {
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(mockPay(guest, 'o1', { outcome: 'success' }, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
    expect(sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it("hides another customer's order", async () => {
    await expect(
      mockPay({ userId: null, guestEmail: 'other@example.com' }, 'o1', { outcome: 'success' }, beforeCutoff),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('is unavailable when mock payments are disabled', async () => {
    envMock.env.MOCK_PAYMENTS_ENABLED = false;
    await expect(mockPay(guest, 'o1', { outcome: 'success' }, beforeCutoff)).rejects.toMatchObject({ code: 'PAYMENTS_UNAVAILABLE' });
  });

  it('drops any card fields a client sends', () => {
    const parsed = mockPaymentSchema.parse({ outcome: 'success', cardNumber: '4111111111111111', cvv: '123' });
    expect(parsed).toEqual({ outcome: 'success' });
  });
});
