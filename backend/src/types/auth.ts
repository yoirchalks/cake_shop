import type { Locale, Role } from '@prisma/client';

// Never includes passwordHash.
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  locale: Locale;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface RefreshResponse {
  token: string;
}

export interface JwtPayload {
  sub: string;
  role: Role;
}

export interface AuthPrincipal {
  id: string;
  role: Role;
}
