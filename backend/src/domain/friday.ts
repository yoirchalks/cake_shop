import { DateTime } from 'luxon';
import { JERUSALEM_ZONE, ORDER_CUTOFF, isFridayOpen, nextAvailableFriday } from './scheduling.js';
import { getHebrewFridayDetails, type HebrewFridayDetails } from './hebrewCalendar.js';

// How many upcoming Fridays customers may choose from.
export const FRIDAYS_AHEAD = 6;

export interface FridayDetails extends HebrewFridayDetails {
  date: string;
  cutoffAt: string;
}

export function parseFriday(isoDate: string): DateTime | null {
  const friday = DateTime.fromISO(isoDate, { zone: JERUSALEM_ZONE });
  return friday.isValid && friday.weekday === 5 ? friday.startOf('day') : null;
}

// Open = a Friday, before its Wednesday cutoff, and within the offered window.
export function isOrderableFriday(isoDate: string, now = new Date()): boolean {
  const friday = parseFriday(isoDate);
  if (!friday || !isFridayOpen(friday, now)) return false;
  return nextAvailableFriday(now, FRIDAYS_AHEAD).some((offered) => offered.toISODate() === friday.toISODate());
}

export function isFridayStillOpen(isoDate: string, now = new Date()): boolean {
  const friday = parseFriday(isoDate);
  return friday !== null && isFridayOpen(friday, now);
}

export function fridayCutoff(friday: DateTime): DateTime {
  return friday.minus({ days: 2 }).set({
    hour: ORDER_CUTOFF.hour,
    minute: ORDER_CUTOFF.minute,
    second: ORDER_CUTOFF.second,
    millisecond: ORDER_CUTOFF.millisecond,
  });
}

// Prisma `@db.Date` columns round-trip as UTC midnight.
export function fridayToDbDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function dbDateToIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function describeFriday(isoDate: string): FridayDetails {
  const friday = DateTime.fromISO(isoDate, { zone: JERUSALEM_ZONE });
  // Built from calendar parts so the server's own timezone can't shift the Hebrew date.
  const calendarDate = new Date(friday.year, friday.month - 1, friday.day, 12);
  return {
    date: isoDate,
    cutoffAt: fridayCutoff(friday).toISO() ?? '',
    ...getHebrewFridayDetails(calendarDate),
  };
}

export function upcomingFridays(now = new Date()): FridayDetails[] {
  return nextAvailableFriday(now, FRIDAYS_AHEAD).map((friday) => describeFriday(friday.toISODate() ?? ''));
}
