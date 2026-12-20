import { DateTime } from 'luxon';

export const JERUSALEM_ZONE = 'Asia/Jerusalem';
export const ORDER_CUTOFF = { weekday: 3, hour: 23, minute: 59, second: 59, millisecond: 999 };

export function nextAvailableFriday(now = new Date(), count = 6): DateTime[] {
  const israelNow = DateTime.fromJSDate(now, { zone: JERUSALEM_ZONE });
  let friday = israelNow.startOf('day');
  while (friday.weekday !== 5) {
    friday = friday.plus({ days: 1 });
  }

  if (israelNow.weekday === 4 || israelNow.weekday === 5) {
    friday = friday.plus({ weeks: 1 });
  } else if (israelNow.weekday === 3) {
    const cutoffWednesday = friday.minus({ days: 2 }).set({
      hour: ORDER_CUTOFF.hour,
      minute: ORDER_CUTOFF.minute,
      second: ORDER_CUTOFF.second,
      millisecond: ORDER_CUTOFF.millisecond,
    });
    if (israelNow > cutoffWednesday) {
      friday = friday.plus({ weeks: 1 });
    }
  }

  const result: DateTime[] = [];
  for (let index = 0; index < count; index += 1) {
    result.push(friday.plus({ weeks: index }));
  }
  return result;
}

export function isFridayOpen(friday: DateTime, now = new Date(), cutoffHour = 23, cutoffMinute = 59): boolean {
  if (friday.setZone(JERUSALEM_ZONE).weekday !== 5) return false;

  const israelNow = DateTime.fromJSDate(now, { zone: JERUSALEM_ZONE });
  const cutoffWednesday = friday.setZone(JERUSALEM_ZONE).minus({ days: 2 }).set({
    hour: cutoffHour,
    minute: cutoffMinute,
    second: 59,
    millisecond: 999,
  });
  return israelNow <= cutoffWednesday;
}
