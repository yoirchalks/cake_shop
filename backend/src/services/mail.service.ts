import { readFile } from 'node:fs/promises';
import type { Locale } from '@prisma/client';
import { env } from '../config/env.js';
import { mailTransporter } from '../config/mail.js';

export type EmailKind = 'login-otp' | 'password-reset-otp' | 'order-confirmation';

export interface EmailJob {
  kind: EmailKind;
  to: string;
  locale: Locale;
  values: Record<string, string>;
}

// Resolves to backend/emails from both src/ (tsx) and dist/ (node).
const TEMPLATE_DIR = new URL('../../emails/', import.meta.url);
const SUBJECT_PREFIX = 'Subject: ';

export async function renderEmail(job: EmailJob): Promise<{ subject: string; text: string }> {
  const template = await readFile(new URL(`${job.kind}.${job.locale}.txt`, TEMPLATE_DIR), 'utf8');
  const filled = template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => job.values[key] ?? '');
  const [firstLine, ...rest] = filled.split('\n');
  return { subject: firstLine.slice(SUBJECT_PREFIX.length).trim(), text: rest.join('\n').trim() };
}

export async function sendEmail(job: EmailJob): Promise<void> {
  const { subject, text } = await renderEmail(job);
  if (!mailTransporter) {
    console.warn(`SMTP not configured; email "${subject}" to ${job.to}:\n${text}`);
    return;
  }
  await mailTransporter.sendMail({ from: env.MAIL_FROM, to: job.to, subject, text });
}
