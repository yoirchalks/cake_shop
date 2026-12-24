import 'dotenv/config';
import { z } from 'zod';

const DEFAULT_PORT = 3000;
const DEFAULT_CORS_ORIGIN = 'http://localhost:4200';
// Kept short; long-lived sessions use the separate httpOnly refresh cookie.
const DEFAULT_JWT_EXPIRES_IN = '15m';
const DEFAULT_REFRESH_TOKEN_TTL_DAYS = 30;

const booleanString = (fallback: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(fallback)
    .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
  JWT_EXPIRES_IN: z.string().min(1).default(DEFAULT_JWT_EXPIRES_IN),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(DEFAULT_REFRESH_TOKEN_TTL_DAYS),
  // Must be "true" for HTTPS deploys; browsers drop Secure cookies over HTTP.
  COOKIE_SECURE: booleanString('false'),
  COOKIE_SAME_SITE: z.enum(['lax', 'none', 'strict']).default('lax'),
  PORT: z.coerce.number().int().positive().default(DEFAULT_PORT),
  CORS_ORIGIN: z.string().min(1).default(DEFAULT_CORS_ORIGIN),
  PUBLIC_API_URL: z.string().default(''),
  // The storefront's address, for links in emails.
  STOREFRONT_URL: z.string().default(DEFAULT_CORS_ORIGIN),
  PICKUP_ADDRESS_EN: z.string().default(''),
  PICKUP_ADDRESS_HE: z.string().default(''),
  PICKUP_HOURS_EN: z.string().default(''),
  PICKUP_HOURS_HE: z.string().default(''),
  DELIVERY_FEE_NIS: z.coerce.number().int().min(0).default(0),
  // Unset, the PayPal endpoints answer PAYMENTS_UNAVAILABLE; production refuses to start without them.
  PAYPAL_CLIENT_ID: z.string().default(''),
  PAYPAL_CLIENT_SECRET: z.string().default(''),
  PAYPAL_ENVIRONMENT: z.enum(['sandbox', 'live']).default('sandbox'),
  // Unset, emails (including OTP codes) are logged instead of sent.
  BREVO_API_KEY: z.string().default(''),
  // Must be a sender or domain verified in Brevo.
  MAIL_FROM_EMAIL: z.string().default('no-reply@localhost'),
  MAIL_FROM_NAME: z.string().default('GreatCakes'),
  UPLOAD_DIR: z.string().default('uploads'),
  // Unset, product images are stored in UPLOAD_DIR; production refuses to start without them.
  CLOUD_NAME: z.string().default(''),
  CLOUD_API_KEY: z.string().default(''),
  CLOUD_API_SECRET: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

const isProduction = parsed.data.NODE_ENV === 'production';

if (isProduction && !parsed.data.COOKIE_SECURE) {
  throw new Error('COOKIE_SECURE must be "true" when NODE_ENV=production');
}
if (isProduction && (!parsed.data.CLOUD_NAME || !parsed.data.CLOUD_API_KEY || !parsed.data.CLOUD_API_SECRET)) {
  throw new Error('CLOUD_NAME, CLOUD_API_KEY and CLOUD_API_SECRET are required when NODE_ENV=production');
}
if (isProduction && (!parsed.data.PAYPAL_CLIENT_ID || !parsed.data.PAYPAL_CLIENT_SECRET)) {
  throw new Error('PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are required when NODE_ENV=production');
}

export const env = {
  ...parsed.data,
  isProduction,
  corsOrigins: parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const;
