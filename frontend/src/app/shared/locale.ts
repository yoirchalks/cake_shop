import { computed, inject, Signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Locale } from './models/order';

export function injectLocale(): Signal<Locale> {
  const translate = inject(TranslateService);
  return computed(() => (translate.currentLang() === 'he' ? 'he' : 'en'));
}
