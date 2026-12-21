import nodemailer from 'nodemailer';
import { env } from './env.js';

const SMTP_PORT_SECURE = 465;

// null when SMTP isn't configured; mail.service logs instead of sending.
export const mailTransporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === SMTP_PORT_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;
