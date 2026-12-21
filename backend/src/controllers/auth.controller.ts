import type { Request, Response } from 'express';
import { HTTP_CREATED, HTTP_NO_CONTENT, HTTP_OK, HTTP_UNAUTHORIZED } from '../constants/http.js';
import { REFRESH_COOKIE_NAME } from '../constants/auth.js';
import { getPrincipal } from '../middleware/auth.js';
import { ApiError } from '../utils/apiError.js';
import { signToken } from '../utils/jwt.js';
import { clearRefreshCookie, setRefreshCookie } from '../utils/cookie.js';
import * as accountService from '../services/account.service.js';
import * as authService from '../services/auth.service.js';
import * as otpAuthService from '../services/otpAuth.service.js';
import { revokeRefreshToken, rotateRefreshToken } from '../services/refreshToken.service.js';
import type { AuthResult } from '../services/auth.service.js';
import type { RefreshResponse } from '../types/auth.js';

function readRefreshCookie(request: Request): string | null {
  const value = (request.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE_NAME];
  return typeof value === 'string' ? value : null;
}

function sendAuth(response: Response, result: AuthResult, status = HTTP_OK): void {
  setRefreshCookie(response, result.refreshToken, result.refreshTokenExpiresAt);
  response.status(status).json(result.response);
}

export async function signup(request: Request, response: Response): Promise<void> {
  sendAuth(response, await authService.signup(request.body), HTTP_CREATED);
}

export async function login(request: Request, response: Response): Promise<void> {
  sendAuth(response, await authService.login(request.body));
}

export async function refresh(request: Request, response: Response): Promise<void> {
  const cookieToken = readRefreshCookie(request);
  if (!cookieToken) {
    throw new ApiError(HTTP_UNAUTHORIZED, 'SESSION_INVALID', 'Missing refresh session');
  }
  const { rawToken, expiresAt, userId, role } = await rotateRefreshToken(cookieToken);
  setRefreshCookie(response, rawToken, expiresAt);
  response.status(HTTP_OK).json({ token: signToken({ sub: userId, role }) } satisfies RefreshResponse);
}

// No requireAuth: must work with an expired access token.
export async function logout(request: Request, response: Response): Promise<void> {
  const cookieToken = readRefreshCookie(request);
  if (cookieToken) await revokeRefreshToken(cookieToken);
  clearRefreshCookie(response);
  response.status(HTTP_NO_CONTENT).send();
}

export async function requestLoginCode(request: Request, response: Response): Promise<void> {
  await otpAuthService.requestLoginCode(request.body);
  response.status(HTTP_NO_CONTENT).send();
}

export async function verifyLoginCode(request: Request, response: Response): Promise<void> {
  sendAuth(response, await otpAuthService.verifyLoginCode(request.body));
}

export async function forgotPassword(request: Request, response: Response): Promise<void> {
  await otpAuthService.requestPasswordResetCode(request.body);
  response.status(HTTP_NO_CONTENT).send();
}

export async function resetPassword(request: Request, response: Response): Promise<void> {
  await otpAuthService.resetPasswordWithCode(request.body);
  clearRefreshCookie(response);
  response.status(HTTP_NO_CONTENT).send();
}

export async function getMe(request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await accountService.getMe(getPrincipal(request).id));
}

export async function updateMe(request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await accountService.updateProfile(getPrincipal(request).id, request.body));
}

export async function updateLocale(request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await accountService.updateLocale(getPrincipal(request).id, request.body));
}

export async function changePassword(request: Request, response: Response): Promise<void> {
  await accountService.changePassword(getPrincipal(request).id, request.body);
  response.status(HTTP_NO_CONTENT).send();
}
