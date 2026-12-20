import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('Cake Shop');
  private readonly translate = inject(TranslateService);

  constructor() {
    const saved = localStorage.getItem('cake-shop-locale');
    const locale = saved === 'he' ? 'he' : 'en';
    this.setLocale(locale);
  }

  protected setLocale(locale: 'en' | 'he'): void {
    this.translate.use(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'he' ? 'rtl' : 'ltr';
    localStorage.setItem('cake-shop-locale', locale);
  }
}
