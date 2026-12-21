import type { FulfillmentMethod, OrderStatus, PaymentStatus } from '@prisma/client';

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

// Customers may only cancel before any money is taken.
export const CUSTOMER_CANCELLABLE_STATUSES: readonly OrderStatus[] = ['awaiting_payment'];

// The Friday can move while the cakes aren't being made yet; the price never changes after payment.
export const FRIDAY_CHANGEABLE_STATUSES: readonly OrderStatus[] = ['awaiting_payment', 'confirmed'];
export const FULFILLMENT_CHANGEABLE_STATUSES: readonly OrderStatus[] = ['awaiting_payment'];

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

// Only these orders count toward ingredient totals.
export const PRODUCTION_ORDER_STATUSES: OrderStatus[] = ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'];
