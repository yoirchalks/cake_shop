import { readFile } from 'node:fs/promises';
import type { Locale } from '@prisma/client';
import { env } from '../config/env.js';

export type EmailKind = 'login-otp' | 'password-reset-otp' | 'order-confirmation' | 'cash-order-confirmation' | 'payment-pending';

export interface EmailJob {
  kind: EmailKind;
  to: string;
  locale: Locale;
  values: Record<string, string>;
}

// Resolves to backend/emails from both src/ (tsx) and dist/ (node).
const TEMPLATE_DIR = new URL('../../emails/', import.meta.url);
const SUBJECT_PREFIX = 'Subject: ';
const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';

export async function renderEmail(job: EmailJob): Promise<{ subject: string; text: string }> {
  const template = await readFile(new URL(`${job.kind}.${job.locale}.txt`, TEMPLATE_DIR), 'utf8');
  const filled = template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => job.values[key] ?? '');
  const [firstLine, ...rest] = filled.split('\n');
  return { subject: firstLine.slice(SUBJECT_PREFIX.length).trim(), text: rest.join('\n').trim() };
}

export async function sendEmail(job: EmailJob): Promise<void> {
  const { subject, text } = await renderEmail(job);
  if (!env.BREVO_API_KEY) {
    console.warn(`Email sending not configured; email "${subject}" to ${job.to}:\n${text}`);
    return;
  }
  const response = await fetch(BREVO_SEND_URL, {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: env.MAIL_FROM_NAME, email: env.MAIL_FROM_EMAIL },
      to: [{ email: job.to }],
      subject,
      textContent: text,
    }),
  });
  if (!response.ok) {
    throw new Error(`Brevo returned ${response.status}: ${await response.text()}`);
  }
}
