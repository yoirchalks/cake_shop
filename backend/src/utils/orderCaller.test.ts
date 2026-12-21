import { describe, expect, it } from 'vitest';
import { ownsOrder } from './orderCaller.js';

describe('order ownership', () => {
  it('matches signed-in owners by user id only', () => {
    expect(ownsOrder({ userId: 'u1', guestEmail: null }, { userId: 'u1', guestEmail: null })).toBe(true);
    expect(ownsOrder({ userId: 'u2', guestEmail: null }, { userId: 'u1', guestEmail: null })).toBe(false);
  });

  it('matches guests by email, case-insensitively, only on guest orders', () => {
    expect(ownsOrder({ userId: null, guestEmail: 'Dana@Example.com' }, { userId: null, guestEmail: 'dana@example.com' })).toBe(true);
    expect(ownsOrder({ userId: null, guestEmail: 'dana@example.com' }, { userId: null, guestEmail: 'maya@example.com' })).toBe(false);
    // A guest email can't open an order that now belongs to an account.
    expect(ownsOrder({ userId: 'u1', guestEmail: 'dana@example.com' }, { userId: null, guestEmail: 'dana@example.com' })).toBe(false);
  });
});
