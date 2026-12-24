import {
  CaptureStatus,
  CheckoutPaymentIntent,
  CustomError,
  OrderStatus as PaypalOrderStatus,
  RefundStatus,
  type Order as PaypalOrder,
} from '@paypal/paypal-server-sdk';
import type { Order } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { isPaypalConfigured, paypalOrders, paypalPayments } from '../lib/paypal.js';
import { env } from '../config/env.js';
import { HTTP_BAD_GATEWAY, HTTP_CONFLICT, HTTP_NOT_FOUND, HTTP_SERVICE_UNAVAILABLE } from '../constants/http.js';
import { PAYPAL_CURRENCY, toPaypalAmount } from '../constants/paypal.js';
import { dbDateToIso, isFridayStillOpen } from '../domain/friday.js';
import { PAYABLE_PAYMENT_STATUSES } from '../domain/orderStatus.js';
import { ApiError } from '../utils/apiError.js';
import { ORDER_INCLUDE, toOrder } from '../utils/orderMappers.js';
import { ownsOrder, type OrderCaller } from '../utils/orderCaller.js';
import { sendOrderConfirmation } from './orderEmails.service.js';
import type { OrderDto } from '../types/order.js';

export interface PaymentConfigDto {
  paypal: { clientId: string; currency: string } | null;
}

export interface CreatePaypalOrderDto {
  paypalOrderId: string;
}

function notPayable(): ApiError {
  return new ApiError(HTTP_CONFLICT, 'ORDER_NOT_PAYABLE', 'This order is not awaiting payment');
}

function paymentError(): ApiError {
  return new ApiError(HTTP_BAD_GATEWAY, 'PAYMENT_ERROR', 'The payment could not be processed');
}

// Only the order still in the state we charged for may be approved or failed.
function payableWhere(order: Order, paypalOrderId: string) {
  return {
    id: order.id,
    paypalOrderId,
    status: 'awaiting_payment' as const,
    paymentStatus: { in: PAYABLE_PAYMENT_STATUSES },
  };
}

export function getPaymentConfig(): PaymentConfigDto {
  return { paypal: isPaypalConfigured() ? { clientId: env.PAYPAL_CLIENT_ID, currency: PAYPAL_CURRENCY } : null };
}

async function loadPayable(caller: OrderCaller, orderId: string, now: Date): Promise<Order> {
  if (!isPaypalConfigured()) {
    throw new ApiError(HTTP_SERVICE_UNAVAILABLE, 'PAYMENTS_UNAVAILABLE', 'Online payment is not available yet');
  }
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !ownsOrder(order, caller)) {
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Order not found');
  }
  if (order.status !== 'awaiting_payment' || !PAYABLE_PAYMENT_STATUSES.includes(order.paymentStatus)) {
    throw notPayable();
  }
  // An unpaid order can't be confirmed after its Friday's cutoff, so nothing is captured then.
  if (!isFridayStillOpen(dbDateToIso(order.selectedFriday), now)) {
    throw new ApiError(HTTP_CONFLICT, 'CUTOFF_PASSED', 'The ordering deadline for this Friday has passed');
  }
  return order;
}

async function loadDto(orderId: string): Promise<OrderDto> {
  return toOrder(await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: ORDER_INCLUDE }));
}

function errorIssues(error: unknown): string[] {
  if (!(error instanceof CustomError) || !error.result) return [];
  const { name, details } = error.result;
  return [name, ...(details ?? []).map((detail) => detail.issue)];
}

// The amount is sent from the stored total; the client's figure only detects a stale page.
export async function createPaypalOrder(
  caller: OrderCaller,
  orderId: string,
  expectedTotalNis: number,
  now = new Date(),
): Promise<CreatePaypalOrderDto> {
  const order = await loadPayable(caller, orderId, now);
  if (order.totalNis !== expectedTotalNis) {
    throw new ApiError(HTTP_CONFLICT, 'ORDER_CHANGED', 'The order total has changed');
  }
  // An earlier attempt may have been captured without us recording it (e.g. a dropped response).
  if (order.paypalOrderId && (await reconcileCompleted(order, order.paypalOrderId, now))) {
    throw notPayable();
  }

  let created: PaypalOrder;
  try {
    ({ result: created } = await paypalOrders.createOrder({
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [
          {
            customId: order.id,
            amount: { currencyCode: PAYPAL_CURRENCY, value: toPaypalAmount(order.totalNis) },
          },
        ],
      },
    }));
  } catch (error) {
    console.error('PayPal create order failed', error);
    throw paymentError();
  }
  if (!created.id) throw paymentError();

  // Conditional on the total we charged for, so a concurrent fulfillment change can't be underpaid.
  const updated = await prisma.order.updateMany({
    where: {
      id: order.id,
      status: 'awaiting_payment',
      paymentStatus: { in: PAYABLE_PAYMENT_STATUSES },
      totalNis: order.totalNis,
    },
    data: { paypalOrderId: created.id },
  });
  if (updated.count !== 1) throw new ApiError(HTTP_CONFLICT, 'ORDER_CHANGED', 'The order total has changed');
  return { paypalOrderId: created.id };
}

async function reconcileCompleted(order: Order, paypalOrderId: string, now: Date): Promise<boolean> {
  let existing: PaypalOrder;
  try {
    ({ result: existing } = await paypalOrders.getOrder({ id: paypalOrderId }));
  } catch (error) {
    console.error('PayPal get order failed', error);
    throw paymentError();
  }
  if (existing.status !== PaypalOrderStatus.Completed) return false;
  await settleCaptured(order, paypalOrderId, existing, now);
  return true;
}

export async function capturePaypalOrder(caller: OrderCaller, orderId: string, now = new Date()): Promise<OrderDto> {
  const owned = await prisma.order.findUnique({ where: { id: orderId } });
  // A repeated capture after success returns the paid order instead of an error.
  if (owned && ownsOrder(owned, caller) && owned.paymentStatus === 'approved') return loadDto(orderId);

  const order = await loadPayable(caller, orderId, now);
  const paypalOrderId = order.paypalOrderId;
  if (!paypalOrderId) throw notPayable();

  let captured: PaypalOrder;
  try {
    ({ result: captured } = await paypalOrders.captureOrder({
      id: paypalOrderId,
      prefer: 'return=representation',
    }));
  } catch (error) {
    const issues = errorIssues(error);
    if (issues.includes('ORDER_ALREADY_CAPTURED')) {
      if (!(await reconcileCompleted(order, paypalOrderId, now))) throw paymentError();
      return loadDto(orderId);
    }
    if (error instanceof CustomError && error.statusCode < 500) {
      // PayPal refused the capture (e.g. a declined card), so no money moved and a retry is safe.
      console.warn('PayPal capture refused', { orderId, issues });
      await markFailed(order, paypalOrderId);
      return loadDto(orderId);
    }
    // Unknown outcome: keep the PayPal order so the next attempt can reconcile it.
    console.error('PayPal capture failed', error);
    throw paymentError();
  }

  await settleCaptured(order, paypalOrderId, captured, now);
  return loadDto(orderId);
}

async function markFailed(order: Order, paypalOrderId: string): Promise<void> {
  await prisma.order.updateMany({ where: payableWhere(order, paypalOrderId), data: { paymentStatus: 'failed' } });
}

async function settleCaptured(order: Order, paypalOrderId: string, paypalOrder: PaypalOrder, now: Date): Promise<void> {
  const capture = paypalOrder.purchaseUnits?.[0]?.payments?.captures?.[0];

  if (capture?.status === CaptureStatus.Pending) {
    // Without a webhook nothing confirms this later; leave the order unpaid for an admin to check.
    console.error('PayPal capture is pending review', { orderId: order.id, paypalOrderId, captureId: capture.id });
    throw new ApiError(HTTP_CONFLICT, 'PAYMENT_PENDING', 'The payment is pending review by PayPal');
  }
  if (paypalOrder.status !== PaypalOrderStatus.Completed || capture?.status !== CaptureStatus.Completed || !capture.id) {
    await markFailed(order, paypalOrderId);
    return;
  }

  const amountMatches =
    capture.amount?.currencyCode === PAYPAL_CURRENCY && capture.amount.value === toPaypalAmount(order.totalNis);
  const approved = amountMatches
    ? await prisma.order.updateMany({
        where: { ...payableWhere(order, paypalOrderId), totalNis: order.totalNis },
        data: { paymentStatus: 'approved', status: 'confirmed', paidAt: now, paypalCaptureId: capture.id },
      })
    : { count: 0 };

  if (approved.count !== 1) {
    const current = await prisma.order.findUnique({ where: { id: order.id }, select: { paypalCaptureId: true } });
    // A concurrent request already recorded this same capture.
    if (current?.paypalCaptureId === capture.id) return;
    // The money moved but the order changed or was cancelled meanwhile: give it back.
    await refundCapture(order.id, capture.id);
    throw new ApiError(HTTP_CONFLICT, 'PAYMENT_REFUNDED', 'The order changed during payment, so the payment was refunded');
  }

  const result = await loadDto(order.id);
  // The payment already succeeded; a mail failure must not turn it into an error.
  await sendOrderConfirmation(result).catch((error: unknown) => console.error('Order confirmation email failed', error));
}

// PayPal orders still unpaid when their Friday's cutoff passes are cancelled; they were never made.
export async function cancelLapsedPaypalOrders(now = new Date()): Promise<number> {
  const unpaid = await prisma.order.findMany({
    where: { paymentMethod: 'paypal', status: 'awaiting_payment', paymentStatus: { in: PAYABLE_PAYMENT_STATUSES } },
  });
  let cancelled = 0;
  for (const order of unpaid) {
    if (isFridayStillOpen(dbDateToIso(order.selectedFriday), now)) continue;
    // A capture we never recorded (e.g. a dropped response) means the customer did pay.
    if (order.paypalOrderId) {
      try {
        if (isPaypalConfigured() && (await reconcileCompleted(order, order.paypalOrderId, now))) continue;
      } catch (error) {
        console.error('Could not check PayPal before cancelling a lapsed order; will retry', { orderId: order.id, error });
        continue;
      }
    }
    const updated = await prisma.order.updateMany({
      where: { id: order.id, status: 'awaiting_payment', paymentStatus: { in: PAYABLE_PAYMENT_STATUSES }, paypalOrderId: order.paypalOrderId },
      data: { status: 'cancelled' },
    });
    cancelled += updated.count;
  }
  return cancelled;
}

// Returns only once PayPal has accepted the refund (or had already refunded the capture).
export async function refundPayment(captureId: string): Promise<void> {
  let status: RefundStatus | undefined;
  try {
    // The request id makes a retried refund for the same capture idempotent.
    const { result } = await paypalPayments.refundCapturedPayment({ captureId, paypalRequestId: `refund-${captureId}` });
    status = result.status;
  } catch (error) {
    if (errorIssues(error).includes('CAPTURE_FULLY_REFUNDED')) return;
    throw error;
  }
  if (status !== RefundStatus.Completed && status !== RefundStatus.Pending) {
    throw new Error(`PayPal refund ended as ${status}`);
  }
}

async function refundCapture(orderId: string, captureId: string): Promise<void> {
  try {
    await refundPayment(captureId);
  } catch (error) {
    console.error('PayPal refund failed; refund it manually', { orderId, captureId, error });
  }
}
