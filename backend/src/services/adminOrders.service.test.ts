import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({ order: { findUnique: vi.fn(), updateMany: vi.fn() } }));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));

const refundPayment = vi.hoisted(() => vi.fn());
vi.mock('./payments.service.js', () => ({ refundPayment }));
vi.mock('../utils/orderMappers.js', () => ({ ORDER_INCLUDE: {}, toAdminOrder: (order: unknown) => order }));

const { updateStatus } = await import('./adminOrders.service.js');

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
