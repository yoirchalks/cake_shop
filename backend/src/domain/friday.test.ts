import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import { JERUSALEM_ZONE } from './scheduling.js';
import { FRIDAYS_AHEAD, dbDateToIso, describeFriday, fridayToDbDate, isOrderableFriday, upcomingFridays } from './friday.js';

const israel = (iso: string) => DateTime.fromISO(iso, { zone: JERUSALEM_ZONE }).toJSDate();

describe('orderable Fridays', () => {
  it('accepts the coming Friday one second before the Wednesday cutoff', () => {
    expect(isOrderableFriday('2026-12-25', israel('2026-12-23T23:59:59'))).toBe(true);
  });

  it('rejects the coming Friday right after the Wednesday cutoff', () => {
    expect(isOrderableFriday('2026-12-25', israel('2026-12-24T00:00:00'))).toBe(false);
    expect(isOrderableFriday('2027-01-01', israel('2026-12-24T00:00:00'))).toBe(true);
  });

  it('uses Israel time even when UTC is still on Wednesday', () => {
    // 22:30 UTC Wednesday is 00:30 Thursday in Jerusalem (UTC+2 in winter).
    expect(isOrderableFriday('2026-12-25', new Date('2026-12-23T22:30:00Z'))).toBe(false);
  });

  it('rejects non-Fridays, past Fridays, and Fridays beyond the offered window', () => {
    const now = israel('2026-12-21T10:00:00');
    expect(isOrderableFriday('2026-12-24', now)).toBe(false);
    expect(isOrderableFriday('2026-12-18', now)).toBe(false);
    expect(isOrderableFriday('not-a-date', now)).toBe(false);
    const lastOffered = upcomingFridays(now).at(-1)?.date ?? '';
    const beyond = DateTime.fromISO(lastOffered).plus({ weeks: 1 }).toISODate() ?? '';
    expect(isOrderableFriday(lastOffered, now)).toBe(true);
    expect(isOrderableFriday(beyond, now)).toBe(false);
  });

  it('lists upcoming Fridays with cutoff and Hebrew calendar details', () => {
    const fridays = upcomingFridays(israel('2026-12-21T10:00:00'));
    expect(fridays).toHaveLength(FRIDAYS_AHEAD);
    expect(fridays[0].date).toBe('2026-12-25');
    expect(fridays[0].cutoffAt).toBe('2026-12-23T23:59:59.999+02:00');
    expect(fridays[0].hebrewDate.he).toBeTruthy();
    expect(fridays[0].parasha.en).toBeTruthy();
  });
});

describe('Friday date storage', () => {
  it('round-trips through the database date column', () => {
    expect(dbDateToIso(fridayToDbDate('2026-12-25'))).toBe('2026-12-25');
    expect(describeFriday('2026-12-25').date).toBe('2026-12-25');
  });
});
