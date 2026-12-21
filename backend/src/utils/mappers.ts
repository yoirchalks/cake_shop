import type { User } from '@prisma/client';
import type { AuthUser } from '../types/auth.js';

export function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    locale: user.locale,
  };
}
