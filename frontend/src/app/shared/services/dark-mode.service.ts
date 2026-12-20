import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class DarkModeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly isLight = signal(true);

  changeMode(): void {
    if (!this.isBrowser) return;
    document.documentElement.classList.toggle('dark');
  }
}
