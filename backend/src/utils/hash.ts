import crypto from 'node:crypto';

// For opaque tokens before storage — a DB leak shouldn't hand out working tokens.
export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
