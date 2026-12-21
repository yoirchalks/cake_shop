import type { Request } from 'express';
import { HTTP_BAD_REQUEST } from '../constants/http.js';
import { getOptionalPrincipal } from '../middleware/auth.js';
import { ApiError } from './apiError.js';

// Exactly one of userId/guestEmail is set.
export interface OrderCaller {
  userId: string | null;
  guestEmail: string | null;
}

// A signed-in caller always wins over any guestEmail also sent.
export function resolveOrderCaller(request: Request, guestEmail: unknown): OrderCaller {
  const principal = getOptionalPrincipal(request);
  if (principal) {
    return { userId: principal.id, guestEmail: null };
  }
  if (typeof guestEmail === 'string' && guestEmail.trim() !== '') {
    return { userId: null, guestEmail: guestEmail.trim().toLowerCase() };
  }
  throw new ApiError(HTTP_BAD_REQUEST, 'VALIDATION_ERROR', 'Sign in or provide guestEmail');
}

export function ownsOrder(order: { userId: string | null; guestEmail: string | null }, caller: OrderCaller): boolean {
  if (caller.userId) return order.userId === caller.userId;
  if (caller.guestEmail) {
    return order.userId === null && order.guestEmail?.toLowerCase() === caller.guestEmail;
  }
  return false;
}
