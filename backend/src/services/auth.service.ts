import type { User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HTTP_CONFLICT, HTTP_UNAUTHORIZED } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { signToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { toAuthUser } from '../utils/mappers.js';
import { issueRefreshToken } from './refreshToken.service.js';
import type { AuthResponse } from '../types/auth.js';
import type { LoginInput, SignupInput } from '../vals/auth.js';

// The raw refresh token only travels via the httpOnly cookie, never in `response`.
export interface AuthResult {
  response: AuthResponse;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export async function signup(input: SignupInput): Promise<AuthResult> {
  const email = input.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new ApiError(HTTP_CONFLICT, 'EMAIL_TAKEN', 'Email already registered');
  }

  const user = await prisma.user.create({
    data: {
      email,
      fullName: input.fullName,
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: 'customer',
      locale: input.locale,
    },
  });
  // Earlier guest orders placed with this email become visible in the new account.
  await prisma.order.updateMany({ where: { userId: null, guestEmail: email }, data: { userId: user.id } });
  return buildAuthResult(user);
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  // One message for both halves so it never reveals which accounts exist.
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new ApiError(HTTP_UNAUTHORIZED, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  return buildAuthResult(user);
}

export async function buildAuthResult(user: User): Promise<AuthResult> {
  const token = signToken({ sub: user.id, role: user.role });
  const { rawToken, expiresAt } = await issueRefreshToken(user.id);
  return { response: { user: toAuthUser(user), token }, refreshToken: rawToken, refreshTokenExpiresAt: expiresAt };
}
