import { HDate, getSedra, ParshaEvent } from '@hebcal/core';

export interface HebrewFridayDetails {
  hebrewDate: { en: string; he: string };
  parasha: { en: string; he: string };
}

export function getHebrewFridayDetails(date: Date): HebrewFridayDetails {
  const hdate = new HDate(date);
  const sedra = getSedra(hdate.getFullYear(), true).lookup(hdate);
  const event = sedra.chag
    ? undefined
    : sedra.parsha
      ? new ParshaEvent(sedra)
      : undefined;

  return {
    hebrewDate: {
      en: hdate.render('en'),
      he: hdate.render('he'),
    },
    parasha: event
      ? {
          en: event.render('en'),
          he: event.render('he'),
        }
      : {
          en: 'Special Sabbath',
          he: 'שבת מיוחדת',
        },
  };
}
