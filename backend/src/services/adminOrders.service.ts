import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HTTP_BAD_GATEWAY, HTTP_CONFLICT, HTTP_NOT_FOUND } from '../constants/http.js';
import { fridayToDbDate } from '../domain/friday.js';
import { ADMIN_VISIBLE_ORDER_WHERE, canAdminTransition, isCashDue } from '../domain/orderStatus.js';
import { ApiError } from '../utils/apiError.js';
import { ORDER_INCLUDE, toAdminOrder } from '../utils/orderMappers.js';
import { cancelOrder } from './freezer.service.js';
import { refundPayment } from './payments.service.js';
import type { AdminOrderDto } from '../types/order.js';
import type { AdminOrderFilter, UpdateOrderStatusInput } from '../vals/order.js';

export async function list(filter: AdminOrderFilter): Promise<AdminOrderDto[]> {
  const where: Prisma.OrderWhereInput = {
    ...ADMIN_VISIBLE_ORDER_WHERE,
    selectedFriday: filter.friday ? fridayToDbDate(filter.friday) : undefined,
    status: filter.status,
    paymentStatus: filter.paymentStatus,
    fulfillmentMethod: filter.fulfillmentMethod,
  };
  const orders = await prisma.order.findMany({
    where,
    include: ORDER_INCLUDE,
    orderBy: [{ selectedFriday: 'asc' }, { createdAt: 'asc' }],
  });
  return orders.map(toAdminOrder);
}

export async function get(orderId: string): Promise<AdminOrderDto> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: ORDER_INCLUDE });
  if (!order) throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Order not found');
  return toAdminOrder(order);
}

export async function updateStatus(orderId: string, input: UpdateOrderStatusInput): Promise<AdminOrderDto> {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Order not found');
  if (!canAdminTransition(order.status, input.status, order.fulfillmentMethod)) {
    throw new ApiError(
      HTTP_CONFLICT,
      'INVALID_STATUS_TRANSITION',
      `Cannot move an order from ${order.status} to ${input.status}`,
    );
  }

  if (input.status === 'cancelled' && order.paymentStatus === 'approved') {
    if (order.paymentMethod === 'cash') {
      await cancelPaidCash(order.id);
    } else {
      await refundAndCancel(order.id, order.paypalCaptureId);
    }
    return get(orderId);
  }

  // Conditional on the status we validated, so concurrent updates can't skip a step.
  const updatedCount =
    input.status === 'cancelled'
      ? await cancelOrder(orderId, { status: order.status })
      : (await prisma.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: input.status } })).count;
  if (updatedCount !== 1) {
    throw new ApiError(HTTP_CONFLICT, 'ORDER_CHANGED', 'The order changed; reload and try again');
  }
  return get(orderId);
}

// Recorded when the admin has taken the cash at pickup or delivery.
export async function markCashPaid(orderId: string, now = new Date()): Promise<AdminOrderDto> {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Order not found');
  if (!isCashDue(order)) throw new ApiError(HTTP_CONFLICT, 'ORDER_NOT_PAYABLE', 'This order has no cash payment due');

  const updated = await prisma.order.updateMany({
    where: { id: orderId, paymentMethod: 'cash', paymentStatus: 'awaiting_payment', status: order.status },
    data: { paymentStatus: 'approved', paidAt: now },
  });
  if (updated.count !== 1) {
    throw new ApiError(HTTP_CONFLICT, 'ORDER_CHANGED', 'The order changed; reload and try again');
  }
  return get(orderId);
}

// The cash is handed back in person; the app only records it.
async function cancelPaidCash(orderId: string): Promise<void> {
  await cancelOrder(orderId, { paymentMethod: 'cash', paymentStatus: 'approved' }, { paymentStatus: 'refunded' });
}

// Money first: if PayPal refuses, the order stays as it was so the admin can retry.
async function refundAndCancel(orderId: string, captureId: string | null): Promise<void> {
  const failed = new ApiError(HTTP_BAD_GATEWAY, 'REFUND_FAILED', 'The refund failed, so the order was not cancelled');
  if (!captureId) throw failed;
  try {
    await refundPayment(captureId);
  } catch (error) {
    console.error('PayPal refund failed', { orderId, captureId, error });
    throw failed;
  }
  // Not conditional on the order status: the money is already back, so the order must not go ahead.
  await cancelOrder(orderId, { paymentStatus: 'approved' }, { paymentStatus: 'refunded' });
}
