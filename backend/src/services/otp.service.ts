import crypto from 'node:crypto';
import type { OtpPurpose, User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HTTP_BAD_REQUEST, HTTP_TOO_MANY_REQUESTS } from '../constants/http.js';
import { OTP_DIGITS, OTP_MAX_ACTIVE_PER_USER, OTP_MAX_ATTEMPTS, OTP_SPACE, OTP_TTL_MS } from '../constants/otp.js';
import { ApiError } from '../utils/apiError.js';
import { sha256Hex } from '../utils/hash.js';

export async function issueCode(userId: string, purpose: OtpPurpose): Promise<string> {
  const active = await prisma.otpCode.count({
    where: { userId, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
  });
  if (active >= OTP_MAX_ACTIVE_PER_USER) {
    throw new ApiError(HTTP_TOO_MANY_REQUESTS, 'RATE_LIMITED', 'Too many codes requested, please try again later');
  }

  const code = String(crypto.randomInt(OTP_SPACE)).padStart(OTP_DIGITS, '0');
  await prisma.otpCode.create({
    data: { userId, purpose, codeHash: sha256Hex(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
  });
  return code;
}

// One message for wrong/expired/exhausted, and for unknown accounts.
function invalidCode(): ApiError {
  return new ApiError(HTTP_BAD_REQUEST, 'INVALID_CODE', 'Code is invalid or expired');
}

// Consumes the code on success; every failure burns an attempt.
// `beforeConsume` runs once the code matches, so it can reject the request and leave the code usable.
export async function verifyCode(
  email: string,
  purpose: OtpPurpose,
  code: string,
  beforeConsume?: (user: User) => void,
): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) throw invalidCode();

  const record = await prisma.otpCode.findFirst({
    where: { userId: user.id, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!record) throw invalidCode();

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.otpCode.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
    throw invalidCode();
  }

  if (!crypto.timingSafeEqual(Buffer.from(sha256Hex(code)), Buffer.from(record.codeHash))) {
    await prisma.otpCode.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
    throw invalidCode();
  }

  beforeConsume?.(user);
  const consumed = await prisma.otpCode.updateMany({
    where: { id: record.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (consumed.count !== 1) throw invalidCode();
  return user.id;
}
