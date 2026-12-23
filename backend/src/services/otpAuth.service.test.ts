import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sha256Hex } from '../utils/hash.js';

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), update: vi.fn() },
  otpCode: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  refreshToken: { deleteMany: vi.fn() },
  order: { updateMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));

const { resetPasswordWithCode } = await import('./otpAuth.service.js');

const CODE = '123456';
const USER = { id: 'u1', fullName: 'Dana Levi', email: 'dana.cakes@example.com' };

describe('password reset with a code', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.user.findUnique.mockResolvedValue(USER);
    prismaMock.otpCode.findFirst.mockResolvedValue({ id: 'otp1', attempts: 0, codeHash: sha256Hex(CODE) });
    prismaMock.otpCode.updateMany.mockResolvedValue({ count: 1 });
  });

  it('rejects a password containing the account name and keeps the code usable', async () => {
    await expect(
      resetPasswordWithCode({ email: USER.email, code: CODE, newPassword: 'Levi2024!' }),
    ).rejects.toMatchObject({ status: 400, code: 'PASSWORD_PERSONAL_INFO' });
    expect(prismaMock.otpCode.updateMany).not.toHaveBeenCalled();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a password containing the email name', async () => {
    await expect(
      resetPasswordWithCode({ email: USER.email, code: CODE, newPassword: 'Dana.Cakes99' }),
    ).rejects.toMatchObject({ code: 'PASSWORD_PERSONAL_INFO' });
  });

  it('checks personal info only after the code matches', async () => {
    await expect(
      resetPasswordWithCode({ email: USER.email, code: '000000', newPassword: 'Levi2024!' }),
    ).rejects.toMatchObject({ code: 'INVALID_CODE' });
  });

  it('consumes the code and saves an acceptable password', async () => {
    await resetPasswordWithCode({ email: USER.email, code: CODE, newPassword: 'Sprinkle-77' });
    expect(prismaMock.otpCode.updateMany).toHaveBeenCalled();
    expect(prismaMock.$transaction).toHaveBeenCalled();
    // Ownership of the email is proven, so its guest orders join the account.
    expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
      where: { userId: null, guestEmail: USER.email },
      data: { userId: USER.id },
    });
  });
});
