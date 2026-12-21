import { describe, expect, it } from 'vitest';
import { allowedAdminTransitions, canAdminTransition, canPaymentTransition } from './orderStatus.js';

describe('order status transitions', () => {
  it('never lets an admin confirm an unpaid order', () => {
    expect(canAdminTransition('awaiting_payment', 'confirmed', 'pickup')).toBe(false);
    expect(allowedAdminTransitions('awaiting_payment', 'delivery')).toEqual(['cancelled']);
  });

  it('routes delivery orders through out_for_delivery', () => {
    expect(allowedAdminTransitions('ready', 'delivery')).toEqual(['out_for_delivery', 'cancelled']);
    expect(canAdminTransition('out_for_delivery', 'completed', 'delivery')).toBe(true);
  });

  it('completes pickup orders directly from ready', () => {
    expect(allowedAdminTransitions('ready', 'pickup')).toEqual(['completed', 'cancelled']);
  });

  it('keeps completed and cancelled orders terminal', () => {
    expect(allowedAdminTransitions('completed', 'pickup')).toEqual([]);
    expect(allowedAdminTransitions('cancelled', 'delivery')).toEqual([]);
  });

  it('does not allow skipping steps', () => {
    expect(canAdminTransition('confirmed', 'ready', 'pickup')).toBe(false);
    expect(canAdminTransition('out_for_delivery', 'cancelled', 'delivery')).toBe(false);
  });
});

describe('payment status transitions', () => {
  it('keeps a failed payment retryable', () => {
    expect(canPaymentTransition('failed', 'approved')).toBe(true);
    expect(canPaymentTransition('failed', 'failed')).toBe(true);
  });

  it('never re-approves or fails an approved payment', () => {
    expect(canPaymentTransition('approved', 'approved')).toBe(false);
    expect(canPaymentTransition('approved', 'failed')).toBe(false);
  });
});
