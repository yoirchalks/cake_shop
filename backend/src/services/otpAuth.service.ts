import type { OtpPurpose } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { OTP_TTL_MINUTES_DISPLAY } from '../constants/otp.js';
import { HTTP_BAD_REQUEST } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { hashPassword } from '../utils/password.js';
import { sendEmail } from './mail.service.js';
import { issueCode, verifyCode } from './otp.service.js';
import { buildAuthResult, type AuthResult } from './auth.service.js';
import { passwordContainsPersonalInfo } from '../vals/auth.js';
import type { RequestOtpInput, ResetPasswordInput, VerifyLoginOtpInput } from '../vals/auth.js';

async function sendCode(input: RequestOtpInput, purpose: OtpPurpose): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  // Same response whether or not the email exists.
  if (!user) return;

  const code = await issueCode(user.id, purpose);
  await sendEmail({
    kind: purpose === 'login' ? 'login-otp' : 'password-reset-otp',
    to: user.email,
    locale: user.locale,
    values: { code, expiresInMinutes: String(OTP_TTL_MINUTES_DISPLAY) },
  });
}

export function requestLoginCode(input: RequestOtpInput): Promise<void> {
  return sendCode(input, 'login');
}

export function requestPasswordResetCode(input: RequestOtpInput): Promise<void> {
  return sendCode(input, 'password_reset');
}

export async function verifyLoginCode(input: VerifyLoginOtpInput): Promise<AuthResult> {
  const userId = await verifyCode(input.email, 'login', input.code);
  return buildAuthResult(await prisma.user.findUniqueOrThrow({ where: { id: userId } }));
}

export async function resetPasswordWithCode(input: ResetPasswordInput): Promise<void> {
  const userId = await verifyCode(input.email, 'password_reset', input.code, (user) => {
    if (passwordContainsPersonalInfo(input.newPassword, user.fullName, user.email)) {
      throw new ApiError(HTTP_BAD_REQUEST, 'PASSWORD_PERSONAL_INFO', 'Password must not contain your name or email');
    }
  });
  const passwordHash = await hashPassword(input.newPassword);
  // A password change ends every session and any other pending code. The emailed code also
  // proves ownership of the address, so earlier guest orders can join the account now.
  await prisma.$transaction([
    prisma.order.updateMany({ where: { userId: null, guestEmail: input.email.toLowerCase() }, data: { userId } }),
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.refreshToken.deleteMany({ where: { userId } }),
    prisma.otpCode.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: new Date() } }),
  ]);
}
