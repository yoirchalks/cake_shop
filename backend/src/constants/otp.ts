export const OTP_DIGITS = 6;
export const OTP_SPACE = 10 ** OTP_DIGITS;

const OTP_TTL_MINUTES = 10;
export const OTP_TTL_MS = OTP_TTL_MINUTES * 60 * 1000;
export const OTP_TTL_MINUTES_DISPLAY = OTP_TTL_MINUTES;

// The attempt cap, not the code length, is what makes 6 digits safe.
export const OTP_MAX_ATTEMPTS = 3;
export const OTP_MAX_ACTIVE_PER_USER = 3;
