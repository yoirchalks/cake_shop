import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

const ORDER_ERROR_CODES = new Set([
  'CUTOFF_PASSED',
  'FREEZER_SOLD_OUT',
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

const ADMIN_ERROR_CODES = new Set([
  'DUPLICATE',
  'FREEZER_STOCK_TOO_LOW',
  'IMAGE_TOO_LARGE',
  'INGREDIENT_IN_USE',
  'INGREDIENT_NOT_FOUND',
  'INVALID_FILE_TYPE',
  'IN_USE',
  'NOT_FOUND',
  'PAN_SIZE_IN_USE',
  'PAYLOAD_TOO_LARGE',
  'TOO_MANY_IMAGES',
  'UNKNOWN_CATEGORY',
  'UNKNOWN_IMAGE',
  'UNKNOWN_TAG',
  'UPLOAD_FAILED',
  'UPLOAD_REJECTED',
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

export function adminErrorKey(error: unknown, fallbackKey: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'ADMIN.ERRORS.SERVER_UNREACHABLE';
    if (error.status === HttpStatusCode.Unauthorized || error.status === HttpStatusCode.Forbidden) {
      return 'ADMIN.ERRORS.NOT_AUTHORIZED';
    }
    if (error.status === HttpStatusCode.TooManyRequests) return 'ADMIN.ERRORS.RATE_LIMITED';
  }
  const code = apiErrorCode(error);
  return code && ADMIN_ERROR_CODES.has(code) ? `ADMIN.ERRORS.${code}` : fallbackKey;
}
