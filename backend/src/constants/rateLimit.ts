const MINUTE_MS = 60 * 1000;

export const GLOBAL_RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
export const GLOBAL_RATE_LIMIT_MAX = 1000;

export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
export const AUTH_RATE_LIMIT_MAX = 30;

// Refresh runs on every page load and carries no guessable secret, so it gets more room.
export const SESSION_RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
export const SESSION_RATE_LIMIT_MAX = 300;

export const ORDER_LOOKUP_RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
export const ORDER_LOOKUP_RATE_LIMIT_MAX = 30;

export const PAYMENT_RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
export const PAYMENT_RATE_LIMIT_MAX = 20;

export const REVIEW_RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
export const REVIEW_RATE_LIMIT_MAX = 20;
