import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DateTime } from 'luxon';
import { CustomError } from '@paypal/paypal-server-sdk';

const prismaMock = vi.hoisted(() => {
  const mock = {
    order: { findMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
    orderItem: { findMany: vi.fn(async () => []) },
    cakeProduct: { update: vi.fn() },
    $transaction: vi.fn(),
  };
  mock.$transaction.mockImplementation((run: (tx: typeof mock) => unknown) => run(mock));
  return mock;
});
const paypalMock = vi.hoisted(() => ({
  isPaypalConfigured: vi.fn(),
  paypalOrders: { createOrder: vi.fn(), captureOrder: vi.fn(), getOrder: vi.fn() },
  paypalPayments: { refundCapturedPayment: vi.fn() },
}));
const sendOrderConfirmation = vi.hoisted(() => vi.fn());

vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));
vi.mock('../lib/paypal.js', () => paypalMock);
vi.mock('../config/env.js', () => ({ env: { PAYPAL_CLIENT_ID: 'client-id' } }));
vi.mock('./orderEmails.service.js', () => ({ sendOrderConfirmation }));

const { cancelLapsedPaypalOrders, capturePaypalOrder, createPaypalOrder, getPaymentConfig } = await import('./payments.service.js');
const { createPaypalOrderSchema } = await import('../vals/order.js');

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
    paypalOrderId: 'PP1',
    paypalCaptureId: null,
    createdAt: new Date('2026-12-21T08:00:00Z'),
    ...overrides,
  };
}

function paypalOrder(captureStatus: string, value = '185.00') {
  return {
    result: {
      id: 'PP1',
      status: captureStatus === 'COMPLETED' ? 'COMPLETED' : 'APPROVED',
      purchaseUnits: [{ payments: { captures: [{ id: 'CAP1', status: captureStatus, amount: { currencyCode: 'ILS', value } }] } }],
    },
  };
}

function paypalError(statusCode: number, name: string, issue?: string): CustomError {
  return Object.assign(Object.create(CustomError.prototype) as CustomError, {
    statusCode,
    result: { name, message: name, debug_id: 'd1', details: issue ? [{ issue }] : [] },
  });
}

const approvedData = { paymentStatus: 'approved', status: 'confirmed', paidAt: beforeCutoff, paypalCaptureId: 'CAP1' };

beforeEach(() => {
  vi.clearAllMocks();
  paypalMock.isPaypalConfigured.mockReturnValue(true);
  prismaMock.order.findUnique.mockResolvedValue(order());
  prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.order.findUniqueOrThrow.mockResolvedValue(order());
  sendOrderConfirmation.mockResolvedValue(undefined);
});

describe('payment config', () => {
  it('exposes only the public client id', () => {
    expect(getPaymentConfig()).toEqual({ paypal: { clientId: 'client-id', currency: 'ILS' } });
    paypalMock.isPaypalConfigured.mockReturnValue(false);
    expect(getPaymentConfig()).toEqual({ paypal: null });
  });
});

describe('create PayPal order', () => {
  beforeEach(() => {
    prismaMock.order.findUnique.mockResolvedValue(order({ paypalOrderId: null }));
    paypalMock.paypalOrders.createOrder.mockResolvedValue({ result: { id: 'PP2' } });
  });

  it('charges the stored total in ILS and records the PayPal order', async () => {
    await expect(createPaypalOrder(guest, 'o1', 185, beforeCutoff)).resolves.toEqual({ paypalOrderId: 'PP2' });
    expect(paypalMock.paypalOrders.createOrder).toHaveBeenCalledWith({
      body: {
        intent: 'CAPTURE',
        purchaseUnits: [{ customId: 'o1', amount: { currencyCode: 'ILS', value: '185.00' } }],
      },
    });
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', status: 'awaiting_payment', paymentStatus: { in: ['awaiting_payment', 'failed'] }, totalNis: 185 },
      data: { paypalOrderId: 'PP2' },
    });
  });

  it('refuses a stale total shown to the customer', async () => {
    await expect(createPaypalOrder(guest, 'o1', 150, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_CHANGED' });
    expect(paypalMock.paypalOrders.createOrder).not.toHaveBeenCalled();
  });

  it('refuses when the total changes while the PayPal order is created', async () => {
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(createPaypalOrder(guest, 'o1', 185, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_CHANGED' });
  });

  it('refuses after the Friday cutoff', async () => {
    await expect(createPaypalOrder(guest, 'o1', 185, afterCutoff)).rejects.toMatchObject({ code: 'CUTOFF_PASSED' });
    expect(paypalMock.paypalOrders.createOrder).not.toHaveBeenCalled();
  });

  it('refuses paid or cancelled orders', async () => {
    prismaMock.order.findUnique.mockResolvedValue(order({ status: 'confirmed', paymentStatus: 'approved' }));
    await expect(createPaypalOrder(guest, 'o1', 185, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
    prismaMock.order.findUnique.mockResolvedValue(order({ status: 'cancelled' }));
    await expect(createPaypalOrder(guest, 'o1', 185, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
  });

  it("hides another customer's order", async () => {
    await expect(
      createPaypalOrder({ userId: null, guestEmail: 'other@example.com' }, 'o1', 185, beforeCutoff),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('is unavailable without PayPal credentials', async () => {
    paypalMock.isPaypalConfigured.mockReturnValue(false);
    await expect(createPaypalOrder(guest, 'o1', 185, beforeCutoff)).rejects.toMatchObject({ code: 'PAYMENTS_UNAVAILABLE' });
  });

  it('records an earlier attempt that was captured instead of charging again', async () => {
    prismaMock.order.findUnique.mockResolvedValue(order());
    paypalMock.paypalOrders.getOrder.mockResolvedValue(paypalOrder('COMPLETED'));
    await expect(createPaypalOrder(guest, 'o1', 185, beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
    expect(paypalMock.paypalOrders.createOrder).not.toHaveBeenCalled();
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: approvedData }));
  });

  it('drops any card fields a client sends', () => {
    const parsed = createPaypalOrderSchema.parse({ expectedTotalNis: 185, cardNumber: '4111111111111111', cvv: '123' });
    expect(parsed).toEqual({ expectedTotalNis: 185 });
  });
});

describe('capture PayPal order', () => {
  it('approves payment and confirms the order when PayPal completes the capture', async () => {
    paypalMock.paypalOrders.captureOrder.mockResolvedValue(paypalOrder('COMPLETED'));
    await capturePaypalOrder(guest, 'o1', beforeCutoff);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'o1',
        paypalOrderId: 'PP1',
        status: 'awaiting_payment',
        paymentStatus: { in: ['awaiting_payment', 'failed'] },
        totalNis: 185,
      },
      data: approvedData,
    });
    expect(sendOrderConfirmation).toHaveBeenCalledOnce();
  });

  it('marks a declined card as failed so the customer can retry', async () => {
    paypalMock.paypalOrders.captureOrder.mockRejectedValue(paypalError(422, 'UNPROCESSABLE_ENTITY', 'INSTRUMENT_DECLINED'));
    await capturePaypalOrder(guest, 'o1', beforeCutoff);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { paymentStatus: 'failed' } }));
    expect(sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it('keeps the order payable when the capture outcome is unknown', async () => {
    paypalMock.paypalOrders.captureOrder.mockRejectedValue(new Error('socket hang up'));
    await expect(capturePaypalOrder(guest, 'o1', beforeCutoff)).rejects.toMatchObject({ code: 'PAYMENT_ERROR' });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('records a capture that PayPal already completed', async () => {
    paypalMock.paypalOrders.captureOrder.mockRejectedValue(paypalError(422, 'UNPROCESSABLE_ENTITY', 'ORDER_ALREADY_CAPTURED'));
    paypalMock.paypalOrders.getOrder.mockResolvedValue(paypalOrder('COMPLETED'));
    await capturePaypalOrder(guest, 'o1', beforeCutoff);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: approvedData }));
  });

  it('refunds when the order changed or was cancelled during payment', async () => {
    paypalMock.paypalOrders.captureOrder.mockResolvedValue(paypalOrder('COMPLETED'));
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.order.findUnique.mockResolvedValueOnce(order()).mockResolvedValueOnce(order()).mockResolvedValueOnce({ paypalCaptureId: null });
    await expect(capturePaypalOrder(guest, 'o1', beforeCutoff)).rejects.toMatchObject({ code: 'PAYMENT_REFUNDED' });
    expect(paypalMock.paypalPayments.refundCapturedPayment).toHaveBeenCalledWith({ captureId: 'CAP1', paypalRequestId: 'refund-CAP1' });
    expect(sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it('refunds a captured amount that differs from the order total', async () => {
    paypalMock.paypalOrders.captureOrder.mockResolvedValue(paypalOrder('COMPLETED', '100.00'));
    prismaMock.order.findUnique.mockResolvedValueOnce(order()).mockResolvedValueOnce(order()).mockResolvedValueOnce({ paypalCaptureId: null });
    await expect(capturePaypalOrder(guest, 'o1', beforeCutoff)).rejects.toMatchObject({ code: 'PAYMENT_REFUNDED' });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
    expect(paypalMock.paypalPayments.refundCapturedPayment).toHaveBeenCalled();
  });

  it('does not refund a capture a concurrent request already recorded', async () => {
    paypalMock.paypalOrders.captureOrder.mockResolvedValue(paypalOrder('COMPLETED'));
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.order.findUnique.mockResolvedValueOnce(order()).mockResolvedValueOnce(order()).mockResolvedValueOnce({ paypalCaptureId: 'CAP1' });
    await capturePaypalOrder(guest, 'o1', beforeCutoff);
    expect(paypalMock.paypalPayments.refundCapturedPayment).not.toHaveBeenCalled();
  });

  it('leaves a pending capture unpaid for review', async () => {
    paypalMock.paypalOrders.captureOrder.mockResolvedValue(paypalOrder('PENDING'));
    await expect(capturePaypalOrder(guest, 'o1', beforeCutoff)).rejects.toMatchObject({ code: 'PAYMENT_PENDING' });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('returns an already paid order without capturing again', async () => {
    prismaMock.order.findUnique.mockResolvedValue(order({ status: 'confirmed', paymentStatus: 'approved' }));
    await capturePaypalOrder(guest, 'o1', beforeCutoff);
    expect(paypalMock.paypalOrders.captureOrder).not.toHaveBeenCalled();
  });

  it('refuses to capture after the Friday cutoff', async () => {
    await expect(capturePaypalOrder(guest, 'o1', afterCutoff)).rejects.toMatchObject({ code: 'CUTOFF_PASSED' });
    expect(paypalMock.paypalOrders.captureOrder).not.toHaveBeenCalled();
  });

  it('refuses when no PayPal payment was started', async () => {
    prismaMock.order.findUnique.mockResolvedValue(order({ paypalOrderId: null }));
    await expect(capturePaypalOrder(guest, 'o1', beforeCutoff)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
  });
});

describe('lapsed PayPal orders', () => {
  const lapsedWhere = { id: 'o1', status: 'awaiting_payment', paymentStatus: { in: ['awaiting_payment', 'failed'] }, paypalOrderId: 'PP1' };

  it('leaves unpaid orders alone just before the cutoff', async () => {
    prismaMock.order.findMany.mockResolvedValue([order()]);
    await expect(cancelLapsedPaypalOrders(beforeCutoff)).resolves.toBe(0);
    expect(paypalMock.paypalOrders.getOrder).not.toHaveBeenCalled();
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('cancels an unpaid order just after the cutoff', async () => {
    prismaMock.order.findMany.mockResolvedValue([order()]);
    paypalMock.paypalOrders.getOrder.mockResolvedValue({ result: { id: 'PP1', status: 'APPROVED' } });
    await expect(cancelLapsedPaypalOrders(afterCutoff)).resolves.toBe(1);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({ where: lapsedWhere, data: { status: 'cancelled' } });
  });

  it('cancels without asking PayPal when no payment was started', async () => {
    prismaMock.order.findMany.mockResolvedValue([order({ paypalOrderId: null })]);
    await cancelLapsedPaypalOrders(afterCutoff);
    expect(paypalMock.paypalOrders.getOrder).not.toHaveBeenCalled();
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { ...lapsedWhere, paypalOrderId: null },
      data: { status: 'cancelled' },
    });
  });

  it('records a capture that was never saved instead of cancelling', async () => {
    prismaMock.order.findMany.mockResolvedValue([order()]);
    paypalMock.paypalOrders.getOrder.mockResolvedValue(paypalOrder('COMPLETED'));
    await expect(cancelLapsedPaypalOrders(afterCutoff)).resolves.toBe(0);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { ...approvedData, paidAt: afterCutoff } }));
    expect(prismaMock.order.updateMany).not.toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'cancelled' } }));
  });

  it('keeps the order for the next run when PayPal cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.order.findMany.mockResolvedValue([order()]);
    paypalMock.paypalOrders.getOrder.mockRejectedValue(new Error('timeout'));
    await expect(cancelLapsedPaypalOrders(afterCutoff)).resolves.toBe(0);
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });
});
