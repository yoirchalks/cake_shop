import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => {
  const mock = {
    order: { findMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    orderItem: { findMany: vi.fn(async () => [] as { productId: string; quantity: number }[]) },
    cakeProduct: { update: vi.fn() },
    $transaction: vi.fn(),
  };
  mock.$transaction.mockImplementation((run: (tx: typeof mock) => unknown) => run(mock));
  return mock;
});
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));

const refundPayment = vi.hoisted(() => vi.fn());
vi.mock('./payments.service.js', () => ({ refundPayment }));
vi.mock('../utils/orderMappers.js', () => ({ ORDER_INCLUDE: {}, toAdminOrder: (order: unknown) => order }));

const { list, markCashPaid, updateStatus } = await import('./adminOrders.service.js');

describe('admin status updates', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects transitions outside the state machine', async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: 'o1', status: 'awaiting_payment', fulfillmentMethod: 'pickup' });
    await expect(updateStatus('o1', { status: 'confirmed' })).rejects.toMatchObject({ code: 'INVALID_STATUS_TRANSITION' });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('rejects out_for_delivery for pickup orders', async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: 'o1', status: 'ready', fulfillmentMethod: 'pickup' });
    await expect(updateStatus('o1', { status: 'out_for_delivery' })).rejects.toMatchObject({ code: 'INVALID_STATUS_TRANSITION' });
  });

  it('fails when the order changed concurrently', async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: 'o1', status: 'confirmed', fulfillmentMethod: 'pickup' });
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(updateStatus('o1', { status: 'preparing' })).rejects.toMatchObject({ code: 'ORDER_CHANGED' });
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({ where: { id: 'o1', status: 'confirmed' }, data: { status: 'preparing' } });
  });

  const paid = { id: 'o1', status: 'confirmed', fulfillmentMethod: 'pickup', paymentStatus: 'approved', paypalCaptureId: 'CAP1' };

  it('refunds a paid order when cancelling it', async () => {
    prismaMock.order.findUnique.mockResolvedValue(paid);
    await updateStatus('o1', { status: 'cancelled' });
    expect(refundPayment).toHaveBeenCalledWith('CAP1');
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', paymentStatus: 'approved' },
      data: { status: 'cancelled', paymentStatus: 'refunded' },
    });
  });

  it('keeps the order when the refund fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.order.findUnique.mockResolvedValue(paid);
    refundPayment.mockRejectedValueOnce(new Error('declined'));
    await expect(updateStatus('o1', { status: 'cancelled' })).rejects.toMatchObject({ code: 'REFUND_FAILED' });
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });
});

describe('cash orders', () => {
  beforeEach(() => vi.clearAllMocks());

  const cashDue = { id: 'o1', status: 'confirmed', fulfillmentMethod: 'pickup', paymentMethod: 'cash', paymentStatus: 'awaiting_payment' };
  const paidAt = new Date('2026-12-25T09:00:00Z');

  it('records the cash as paid', async () => {
    prismaMock.order.findUnique.mockResolvedValue(cashDue);
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    await markCashPaid('o1', paidAt);
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', paymentMethod: 'cash', paymentStatus: 'awaiting_payment', status: 'confirmed' },
      data: { paymentStatus: 'approved', paidAt },
    });
  });

  it('refuses to mark PayPal, paid, or cancelled orders as cash paid', async () => {
    for (const order of [
      { ...cashDue, paymentMethod: 'paypal' },
      { ...cashDue, paymentStatus: 'approved' },
      { ...cashDue, status: 'cancelled' },
    ]) {
      prismaMock.order.findUnique.mockResolvedValue(order);
      await expect(markCashPaid('o1', paidAt)).rejects.toMatchObject({ code: 'ORDER_NOT_PAYABLE' });
    }
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('cancels a paid cash order without a PayPal refund', async () => {
    prismaMock.order.findUnique.mockResolvedValue({ ...cashDue, paymentStatus: 'approved', paypalCaptureId: null });
    await updateStatus('o1', { status: 'cancelled' });
    expect(refundPayment).not.toHaveBeenCalled();
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', paymentMethod: 'cash', paymentStatus: 'approved' },
      data: { status: 'cancelled', paymentStatus: 'refunded' },
    });
  });

  it('cancels an unpaid cash order without touching its payment', async () => {
    prismaMock.order.findUnique.mockResolvedValue(cashDue);
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    await updateStatus('o1', { status: 'cancelled' });
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({ where: { id: 'o1', status: 'confirmed' }, data: { status: 'cancelled' } });
  });

  it('puts the frozen cakes of a cancelled order back in the freezer', async () => {
    prismaMock.order.findUnique.mockResolvedValue(cashDue);
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.orderItem.findMany.mockResolvedValue([{ productId: 'p1', quantity: 2 }]);
    await updateStatus('o1', { status: 'cancelled' });
    expect(prismaMock.orderItem.findMany).toHaveBeenCalledWith({ where: { orderId: 'o1', fromFreezer: true, productId: { not: null } } });
    expect(prismaMock.cakeProduct.update).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { freezerStock: { increment: 2 } } });
  });

  it('does not restock the freezer when the cancellation lost a race', async () => {
    prismaMock.order.findUnique.mockResolvedValue(cashDue);
    prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(updateStatus('o1', { status: 'cancelled' })).rejects.toMatchObject({ code: 'ORDER_CHANGED' });
    expect(prismaMock.cakeProduct.update).not.toHaveBeenCalled();
  });
});

describe('admin order list', () => {
  it('leaves out PayPal orders that were never paid', async () => {
    prismaMock.order.findMany.mockResolvedValue([]);
    await list({ status: 'confirmed' });
    expect(prismaMock.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'confirmed',
          NOT: { paymentMethod: 'paypal', paymentStatus: { in: ['awaiting_payment', 'failed'] } },
        }),
      }),
    );
  });
});
