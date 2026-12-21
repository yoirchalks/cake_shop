import { z } from 'zod';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
export const MAX_NAME_LENGTH = 80;
export const PHONE_PATTERN = /^[\d\s+\-()]{7,20}$/;
const REQUIRED_COMPLEXITY_CLASSES = 3;
const COMPLEXITY_CLASSES: readonly RegExp[] = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/];
const MIN_PERSONAL_TOKEN_LENGTH = 3;

export const localeSchema = z.enum(['en', 'he']);
export const emailSchema = z.email().max(254);
export const phoneSchema = z.string().trim().regex(PHONE_PATTERN, 'Invalid phone number');

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, 'Password must be at least 8 characters')
  .max(MAX_PASSWORD_LENGTH, 'Password is too long')
  .refine((value) => COMPLEXITY_CLASSES.filter((pattern) => pattern.test(value)).length >= REQUIRED_COMPLEXITY_CLASSES, {
    message: 'Password must include at least 3 of: lowercase, uppercase, number, special character',
  });

export function passwordContainsPersonalInfo(password: string, fullName: string, email: string): boolean {
  const lower = password.toLowerCase();
  return [...fullName.split(/\s+/), email.split('@')[0] ?? '']
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length >= MIN_PERSONAL_TOKEN_LENGTH)
    .some((token) => lower.includes(token));
}

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Full name is required').max(MAX_NAME_LENGTH),
    email: emailSchema,
    password: passwordSchema,
    phone: phoneSchema.optional(),
    locale: localeSchema.default('en'),
  })
  .refine((data) => !passwordContainsPersonalInfo(data.password, data.fullName, data.email), {
    path: ['password'],
    message: 'Password must not contain your name or email',
  });

export const requestOtpSchema = z.object({ email: emailSchema });

export const verifyLoginOtpSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
});

export const resetPasswordSchema = verifyLoginOtpSchema.extend({ newPassword: passwordSchema });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  phone: phoneSchema.nullable(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const updateLocaleSchema = z.object({ locale: localeSchema });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyLoginOtpInput = z.infer<typeof verifyLoginOtpSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateLocaleInput = z.infer<typeof updateLocaleSchema>;
