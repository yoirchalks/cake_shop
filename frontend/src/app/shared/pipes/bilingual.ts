import { Pipe, PipeTransform } from '@angular/core';
import { BilingualText, Locale } from '../models/order';

@Pipe({ name: 'bilingual' })
export class BilingualPipe implements PipeTransform {
  transform(text: BilingualText, locale: Locale): string {
    return text[locale] || text.en;
  }
}
