import type { Response } from 'express';
import { env } from '../config/env.js';
import { REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH } from '../constants/auth.js';

// Shared so clear always matches set; a mismatched flag makes the browser keep the old cookie.
function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: REFRESH_COOKIE_PATH,
  } as const;
}

export function setRefreshCookie(response: Response, rawToken: string, expiresAt: Date): void {
  response.cookie(REFRESH_COOKIE_NAME, rawToken, { ...cookieOptions(), expires: expiresAt });
}

export function clearRefreshCookie(response: Response): void {
  response.clearCookie(REFRESH_COOKIE_NAME, cookieOptions());
}
