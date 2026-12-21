import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Mirrors the backend signup schema so users see these errors before submitting.
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_NAME_LENGTH = 80;
export const MAX_EMAIL_LENGTH = 254;
export const PHONE_PATTERN = /^[\d\s+\-()]{7,20}$/;

const REQUIRED_COMPLEXITY_CLASSES = 3;
const COMPLEXITY_CLASSES: readonly RegExp[] = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/];
const MIN_PERSONAL_TOKEN_LENGTH = 3;

export const passwordComplexity: ValidatorFn = (control) => {
  const value = String(control.value ?? '');
  if (!value) return null;
  const classes = COMPLEXITY_CLASSES.filter((pattern) => pattern.test(value)).length;
  return classes >= REQUIRED_COMPLEXITY_CLASSES ? null : { complexity: true };
};

function containsPersonalInfo(password: string, fullName: string, email: string): boolean {
  const lower = password.toLowerCase();
  return [...fullName.split(/\s+/), email.split('@')[0] ?? '']
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length >= MIN_PERSONAL_TOKEN_LENGTH)
    .some((token) => lower.includes(token));
}

// Group validators: errors land on the group and are shown under the related field.
export const passwordNotPersonal: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const { password, fullName, email } = group.value as Record<string, string>;
  return password && containsPersonalInfo(password, fullName ?? '', email ?? '')
    ? { personalInfo: true }
    : null;
};

export const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const { password, confirmPassword } = group.value as Record<string, string>;
  return confirmPassword && password !== confirmPassword ? { mismatch: true } : null;
};
