import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { HTTP_CONFLICT, HTTP_NOT_FOUND, HTTP_SERVICE_UNAVAILABLE } from '../constants/http.js';
import { dbDateToIso, isFridayStillOpen } from '../domain/friday.js';
import { PAYABLE_PAYMENT_STATUSES } from '../domain/orderStatus.js';
import { ApiError } from '../utils/apiError.js';
import { ORDER_INCLUDE, toOrder } from '../utils/orderMappers.js';
import { ownsOrder, type OrderCaller } from '../utils/orderCaller.js';
import { sendOrderConfirmation } from './orderEmails.service.js';
import type { OrderDto } from '../types/order.js';
import type { MockPaymentInput } from '../vals/order.js';

// Simulates a provider result. Never receives, stores, or forwards card data.
export async function mockPay(caller: OrderCaller, orderId: string, input: MockPaymentInput, now = new Date()): Promise<OrderDto> {
  if (!env.MOCK_PAYMENTS_ENABLED) {
    throw new ApiError(HTTP_SERVICE_UNAVAILABLE, 'PAYMENTS_UNAVAILABLE', 'Online payment is not available yet');
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !ownsOrder(order, caller)) {
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Order not found');
  }
  if (order.status !== 'awaiting_payment' || !PAYABLE_PAYMENT_STATUSES.includes(order.paymentStatus)) {
    throw new ApiError(HTTP_CONFLICT, 'ORDER_NOT_PAYABLE', 'This order is not awaiting payment');
  }
  // An unpaid order can't be confirmed after its Friday's cutoff.
  if (!isFridayStillOpen(dbDateToIso(order.selectedFriday), now)) {
    throw new ApiError(HTTP_CONFLICT, 'CUTOFF_PASSED', 'The ordering deadline for this Friday has passed');
  }

  const approved = input.outcome === 'success';
  // Conditional so a double submit or concurrent cancel can't approve twice or revive an order.
  const updated = await prisma.order.updateMany({
    where: { id: order.id, status: 'awaiting_payment', paymentStatus: { in: PAYABLE_PAYMENT_STATUSES } },
    data: approved ? { paymentStatus: 'approved', status: 'confirmed', paidAt: now } : { paymentStatus: 'failed' },
  });
  if (updated.count !== 1) {
    throw new ApiError(HTTP_CONFLICT, 'ORDER_NOT_PAYABLE', 'This order is not awaiting payment');
  }

  const result = toOrder(await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: ORDER_INCLUDE }));
  if (approved) {
    // The payment already succeeded; a mail failure must not turn it into an error.
    await sendOrderConfirmation(result).catch((error: unknown) => console.error('Order confirmation email failed', error));
  }
  return result;
}
