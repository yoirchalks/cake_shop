import crypto from 'node:crypto';
import type { Role } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { HTTP_UNAUTHORIZED } from '../constants/http.js';
import { REFRESH_TOKEN_BYTES } from '../constants/auth.js';
import { ApiError } from '../utils/apiError.js';
import { sha256Hex } from '../utils/hash.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function generateRawToken(): string {
  return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
}

function expiry(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * MS_PER_DAY);
}

function sessionInvalid(): ApiError {
  return new ApiError(HTTP_UNAUTHORIZED, 'SESSION_INVALID', 'Session is no longer valid');
}

export async function issueRefreshToken(userId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateRawToken();
  const expiresAt = expiry();
  await prisma.refreshToken.create({ data: { userId, tokenHash: sha256Hex(rawToken), expiresAt } });
  return { rawToken, expiresAt };
}

export async function rotateRefreshToken(
  rawToken: string,
): Promise<{ rawToken: string; expiresAt: Date; userId: string; role: Role }> {
  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256Hex(rawToken) },
    include: { user: { select: { id: true, role: true } } },
  });
  if (!record || record.revokedAt || record.expiresAt < new Date()) {
    throw sessionInvalid();
  }

  const newRawToken = generateRawToken();
  const expiresAt = expiry();
  // Conditional revoke so two concurrent refreshes can't both rotate the same token.
  await prisma.$transaction(async (tx) => {
    const revoked = await tx.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count !== 1) throw sessionInvalid();
    await tx.refreshToken.create({ data: { userId: record.userId, tokenHash: sha256Hex(newRawToken), expiresAt } });
  });

  return { rawToken: newRawToken, expiresAt, userId: record.user.id, role: record.user.role };
}

// updateMany so a stale cookie never throws; logout must be idempotent.
export async function revokeRefreshToken(rawToken: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: sha256Hex(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
