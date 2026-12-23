import { HttpErrorResponse } from '@angular/common/http';

const ORDER_ERROR_CODES = new Set([
  'CUTOFF_PASSED',
  'FRIDAY_UNAVAILABLE',
  'INVALID_STATUS_TRANSITION',
  'NOT_FOUND',
  'ORDER_CHANGED',
  'ORDER_LOCKED',
  'ORDER_NOT_PAYABLE',
  'OUTSIDE_DELIVERY_AREA',
  'PAYMENTS_UNAVAILABLE',
  'PAYMENT_ERROR',
  'PAYMENT_PENDING',
  'PAYMENT_REFUNDED',
  'PICKUP_UNAVAILABLE',
  'PRODUCT_NOT_FOUND',
  'RATE_LIMITED',
  'REFUND_FAILED',
  'VALIDATION_ERROR',
]);

export function apiErrorCode(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null && 'code' in body && typeof body.code === 'string') {
    return body.code;
  }
  return null;
}

export function orderErrorKey(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 0) return 'ORDERS.ERRORS.SERVER_UNREACHABLE';
  const code = apiErrorCode(error);
  return code && ORDER_ERROR_CODES.has(code) ? `ORDERS.ERRORS.${code}` : 'ORDERS.ERRORS.GENERIC';
}
