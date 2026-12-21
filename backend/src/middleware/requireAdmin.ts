import type { NextFunction, Request, Response } from 'express';
import { HTTP_FORBIDDEN } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { getPrincipal } from './auth.js';

// Must be mounted after `requireAuth`.
export function requireAdmin(request: Request, _response: Response, next: NextFunction): void {
  if (getPrincipal(request).role !== 'admin') {
    next(new ApiError(HTTP_FORBIDDEN, 'FORBIDDEN', 'Admin access required'));
    return;
  }
  next();
}
