import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { AUTH_USER_KEY } from '../constants/auth.js';
import { HTTP_UNAUTHORIZED } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { verifyToken } from '../utils/jwt.js';
import type { AuthPrincipal } from '../types/auth.js';

const BEARER_PREFIX = 'Bearer ';

type RequestWithPrincipal = Request & { [AUTH_USER_KEY]?: AuthPrincipal };

// Only call from handlers mounted behind `requireAuth`.
export function getPrincipal(request: Request): AuthPrincipal {
  const principal = (request as RequestWithPrincipal)[AUTH_USER_KEY];
  if (!principal) {
    throw new ApiError(HTTP_UNAUTHORIZED, 'UNAUTHORIZED', 'Not authenticated');
  }
  return principal;
}

export function getOptionalPrincipal(request: Request): AuthPrincipal | null {
  return (request as RequestWithPrincipal)[AUTH_USER_KEY] ?? null;
}

async function authenticate(header: string): Promise<AuthPrincipal> {
  let payload: ReturnType<typeof verifyToken>;
  try {
    payload = verifyToken(header.slice(BEARER_PREFIX.length));
  } catch {
    throw new ApiError(HTTP_UNAUTHORIZED, 'UNAUTHORIZED', 'Invalid token');
  }

  // Role is read from the DB, not the token, so a demoted admin loses access immediately.
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true } });
  if (!user) {
    throw new ApiError(HTTP_UNAUTHORIZED, 'SESSION_INVALID', 'Session is no longer valid');
  }
  return { id: user.id, role: user.role };
}

export async function requireAuth(request: Request, _response: Response, next: NextFunction): Promise<void> {
  const header = request.headers.authorization;
  if (!header?.startsWith(BEARER_PREFIX)) {
    next(new ApiError(HTTP_UNAUTHORIZED, 'UNAUTHORIZED', 'Missing bearer token'));
    return;
  }
  try {
    (request as RequestWithPrincipal)[AUTH_USER_KEY] = await authenticate(header);
    next();
  } catch (error) {
    next(error);
  }
}

// Missing token passes through as guest; a present-but-invalid token still 401s.
export async function optionalAuth(request: Request, _response: Response, next: NextFunction): Promise<void> {
  const header = request.headers.authorization;
  if (!header?.startsWith(BEARER_PREFIX)) {
    next();
    return;
  }
  try {
    (request as RequestWithPrincipal)[AUTH_USER_KEY] = await authenticate(header);
    next();
  } catch (error) {
    next(error);
  }
}
