import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import { JERUSALEM_ZONE, isFridayOpen, nextAvailableFriday } from './scheduling.js';

describe('Friday scheduling', () => {
  it('offers the upcoming Friday just before Wednesday cutoff', () => {
    const now = DateTime.fromISO('2026-12-23T23:58:59', { zone: JERUSALEM_ZONE }).toJSDate();
    const fridays = nextAvailableFriday(now, 1);
    expect(fridays[0].toISODate()).toBe('2026-12-25');
  });

  it('offers the following Friday just after Wednesday cutoff', () => {
    const now = DateTime.fromISO('2026-12-24T00:00:00', { zone: JERUSALEM_ZONE }).toJSDate();
    const fridays = nextAvailableFriday(now, 1);
    expect(fridays[0].toISODate()).toBe('2027-01-01');

    const justAfterCutoff = DateTime.fromISO('2026-12-24T00:00:00', { zone: JERUSALEM_ZONE }).toJSDate();
    expect(nextAvailableFriday(justAfterCutoff, 1)[0].toISODate()).toBe('2027-01-01');
  });

  it('rejects an order after the Friday cutoff', () => {
    const friday = DateTime.fromISO('2026-12-25', { zone: JERUSALEM_ZONE });
    const justAfter = DateTime.fromISO('2026-12-24T00:00:00', { zone: JERUSALEM_ZONE }).toJSDate();
    expect(isFridayOpen(friday, justAfter)).toBe(false);
  });
});
