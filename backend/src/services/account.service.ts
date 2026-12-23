import { prisma } from '../lib/prisma.js';
import { HTTP_BAD_REQUEST, HTTP_UNAUTHORIZED } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { toAuthUser } from '../utils/mappers.js';
import { passwordContainsPersonalInfo } from '../vals/auth.js';
import type { AuthUser } from '../types/auth.js';
import type { ChangePasswordInput, UpdateLocaleInput, UpdateProfileInput } from '../vals/auth.js';

export async function getMe(userId: string): Promise<AuthUser> {
  return toAuthUser(await prisma.user.findUniqueOrThrow({ where: { id: userId } }));
}

export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<AuthUser> {
  return toAuthUser(await prisma.user.update({ where: { id: userId }, data: input }));
}

export async function updateLocale(userId: string, input: UpdateLocaleInput): Promise<AuthUser> {
  return toAuthUser(await prisma.user.update({ where: { id: userId }, data: { locale: input.locale } }));
}

export async function changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw new ApiError(HTTP_UNAUTHORIZED, 'INVALID_CREDENTIALS', 'Current password is incorrect');
  }
  if (passwordContainsPersonalInfo(input.newPassword, user.fullName, user.email)) {
    throw new ApiError(HTTP_BAD_REQUEST, 'VALIDATION_ERROR', 'Password must not contain your name or email');
  }
  const passwordHash = await hashPassword(input.newPassword);
  // A password change signs every device out.
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.refreshToken.deleteMany({ where: { userId } }),
  ]);
}
