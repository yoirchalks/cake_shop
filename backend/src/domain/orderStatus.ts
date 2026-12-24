import type { FulfillmentMethod, OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';

type PaymentState = { status: OrderStatus; paymentMethod: PaymentMethod; paymentStatus: PaymentStatus };

// `awaiting_payment` -> `confirmed` happens only through payment approval, never by an admin.
const ADMIN_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  awaiting_payment: ['cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'completed', 'cancelled'],
  out_for_delivery: ['completed'],
  completed: [],
  cancelled: [],
};

export function allowedAdminTransitions(status: OrderStatus, method: FulfillmentMethod): OrderStatus[] {
  return ADMIN_ORDER_TRANSITIONS[status].filter((next) => {
    if (status !== 'ready') return true;
    // Delivery orders must go out before they complete; pickup orders never go out.
    if (next === 'out_for_delivery') return method === 'delivery';
    if (next === 'completed') return method === 'pickup';
    return true;
  });
}

export function canAdminTransition(status: OrderStatus, next: OrderStatus, method: FulfillmentMethod): boolean {
  return allowedAdminTransitions(status, method).includes(next);
}

// The Friday can move while the cakes aren't being made yet; the price never changes after payment.
export const FRIDAY_CHANGEABLE_STATUSES: readonly OrderStatus[] = ['awaiting_payment', 'confirmed'];

// The fee can change the total, so only orders nobody has paid for yet may change fulfillment.
export function canChangeFulfillment(order: PaymentState): boolean {
  if (order.status === 'awaiting_payment') return true;
  return isCashDue(order) && order.status === 'confirmed';
}

// A cash order is confirmed when placed and paid by hand at pickup or delivery.
export function isCashDue(order: PaymentState): boolean {
  return order.paymentMethod === 'cash' && order.paymentStatus === 'awaiting_payment' && order.status !== 'cancelled';
}

const PAYMENT_TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  awaiting_payment: ['approved', 'failed'],
  // A failed payment stays retryable.
  failed: ['approved', 'failed'],
  approved: ['refunded'],
  refunded: [],
};

export function canPaymentTransition(status: PaymentStatus, next: PaymentStatus): boolean {
  return PAYMENT_TRANSITIONS[status].includes(next);
}

export const PAYABLE_PAYMENT_STATUSES: PaymentStatus[] = ['awaiting_payment', 'failed'];

// PayPal orders nobody has paid for stay out of the admin system; the customer can still pay or they lapse at the cutoff.
export const ADMIN_VISIBLE_ORDER_WHERE: Prisma.OrderWhereInput = {
  NOT: { paymentMethod: 'paypal', paymentStatus: { in: PAYABLE_PAYMENT_STATUSES } },
};

// Only these orders count toward ingredient totals.
export const PRODUCTION_ORDER_STATUSES: OrderStatus[] = ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'];

// Paid orders, plus cash orders whose payment is collected at handover.
export const PRODUCTION_ORDER_WHERE: Prisma.OrderWhereInput = {
  status: { in: PRODUCTION_ORDER_STATUSES },
  OR: [{ paymentStatus: 'approved' }, { paymentMethod: 'cash', paymentStatus: 'awaiting_payment' }],
};
