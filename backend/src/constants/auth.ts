export const BCRYPT_SALT_ROUNDS = 12;

export const AUTH_USER_KEY = 'authUser';

export const REFRESH_TOKEN_BYTES = 32;

// httpOnly so XSS can't read it; scoped to /api/auth so it isn't sent on every call.
export const REFRESH_COOKIE_NAME = 'refreshToken';
export const REFRESH_COOKIE_PATH = '/api/auth';
