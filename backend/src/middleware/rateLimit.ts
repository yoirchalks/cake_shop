import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { Request, Response } from 'express';
import { HTTP_TOO_MANY_REQUESTS } from '../constants/http.js';
import * as limits from '../constants/rateLimit.js';

function tooManyRequests(_request: Request, response: Response): void {
  response.status(HTTP_TOO_MANY_REQUESTS).json({ message: 'Too many requests, please try again later', code: 'RATE_LIMITED' });
}

// Behind Railway's edge `request.ip` is a proxy shared by many visitors; the edge sends theirs in X-Real-IP.
export function clientKey(request: Request): string {
  return ipKeyGenerator(request.get('x-real-ip') ?? request.ip ?? '');
}

function limiter(windowMs: number, limit: number) {
  return rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, keyGenerator: clientKey, handler: tooManyRequests });
}

export const globalRateLimiter = limiter(limits.GLOBAL_RATE_LIMIT_WINDOW_MS, limits.GLOBAL_RATE_LIMIT_MAX);
// Keyed on IP, not submitted email, so it can't be used to lock out another account.
export const authRateLimiter = limiter(limits.AUTH_RATE_LIMIT_WINDOW_MS, limits.AUTH_RATE_LIMIT_MAX);
export const sessionRateLimiter = limiter(limits.SESSION_RATE_LIMIT_WINDOW_MS, limits.SESSION_RATE_LIMIT_MAX);
// Order ID + email is an enumeration oracle; keep guessing expensive.
export const orderLookupRateLimiter = limiter(limits.ORDER_LOOKUP_RATE_LIMIT_WINDOW_MS, limits.ORDER_LOOKUP_RATE_LIMIT_MAX);
export const paymentRateLimiter = limiter(limits.PAYMENT_RATE_LIMIT_WINDOW_MS, limits.PAYMENT_RATE_LIMIT_MAX);
export const reviewRateLimiter = limiter(limits.REVIEW_RATE_LIMIT_WINDOW_MS, limits.REVIEW_RATE_LIMIT_MAX);
