import { Pipe, PipeTransform } from '@angular/core';
import { Locale } from '../models/order';

const SHOP_ZONE = 'Asia/Jerusalem';
const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

// A YYYY-MM-DD value is a calendar day and is shown as-is; full timestamps are shown in Israel time.
@Pipe({ name: 'localDate' })
export class LocalDatePipe implements PipeTransform {
  transform(value: string, locale: Locale, withTime = false): string {
    const calendarOnly = CALENDAR_DATE.test(value);
    const date = new Date(calendarOnly ? `${value}T12:00:00Z` : value);
    return new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      timeZone: calendarOnly ? 'UTC' : SHOP_ZONE,
    }).format(date);
  }
}
