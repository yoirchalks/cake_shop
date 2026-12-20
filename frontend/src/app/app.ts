import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DarkModeService } from './shared/services/dark-mode.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly translate = inject(TranslateService);
  protected readonly darkModeService = inject(DarkModeService);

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

  protected onClickDarkMode(): void {
    this.darkModeService.isLight.set(!this.darkModeService.isLight());
    this.darkModeService.changeMode();
  }
}
