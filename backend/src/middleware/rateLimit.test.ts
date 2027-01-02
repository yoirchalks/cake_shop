import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { clientKey } from './rateLimit.js';

function request(realIp: string | undefined, ip: string): Request {
  return { ip, get: () => realIp } as unknown as Request;
}

describe('rate limit key', () => {
  it('follows the visitor, not the proxy in front of them', () => {
    expect(clientKey(request('203.0.113.7', '10.0.0.1'))).toBe('203.0.113.7');
    expect(clientKey(request('203.0.113.8', '10.0.0.1'))).toBe('203.0.113.8');
  });

  it('falls back to the connection address without the header', () => {
    expect(clientKey(request(undefined, '127.0.0.1'))).toBe('127.0.0.1');
  });
});
