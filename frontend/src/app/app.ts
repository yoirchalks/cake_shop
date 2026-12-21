import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from './shared/services/auth.service';
import { CartService } from './shared/services/cart.service';
import { DarkModeService } from './shared/services/dark-mode.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  protected readonly darkModeService = inject(DarkModeService);
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);

  constructor() {
    const saved = localStorage.getItem('cake-shop-locale');
    const locale = saved === 'he' ? 'he' : 'en';
    this.setLocale(locale);
    this.auth.restoreSession().subscribe();
  }

  protected setLocale(locale: 'en' | 'he'): void {
    this.translate.use(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'he' ? 'rtl' : 'ltr';
    localStorage.setItem('cake-shop-locale', locale);
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl('/'));
  }

  protected onClickDarkMode(): void {
    this.darkModeService.isLight.set(!this.darkModeService.isLight());
    this.darkModeService.changeMode();
  }
}
