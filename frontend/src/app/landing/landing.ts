import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../shared/locale';
import { FridayDetails, Product } from '../shared/models/order';
import { LocalDatePipe } from '../shared/pipes/local-date';
import { ShopService } from '../shared/services/shop.service';

const FEATURED_COUNT = 3;
const PLACEHOLDER_IMAGE = 'assets/cake-placeholder.svg';

@Component({
  selector: 'app-landing',
  imports: [NgOptimizedImage, RouterLink, TranslatePipe, LocalDatePipe],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing {
  private readonly shop = inject(ShopService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly locale = injectLocale();
  protected readonly products = signal<Product[]>([]);
  protected readonly friday = signal<FridayDetails | null>(null);

  protected readonly featured = computed(() => this.products().slice(0, FEATURED_COUNT));
  protected readonly heroImages = computed(() => {
    const images = this.featured().map((product) => product.imageUrl);
    return images.length ? images : [PLACEHOLDER_IMAGE];
  });
  protected readonly parasha = computed(() => {
    const parasha = this.friday()?.parasha;
    return parasha ? parasha[this.locale()] || parasha.en : null;
  });

  constructor() {
    this.shop
      .products()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (products) => this.products.set(products), error: () => undefined });
    this.shop
      .fridays()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fridays) => this.friday.set(fridays[0] ?? null),
        error: () => undefined,
      });
  }

  protected productName(product: Product): string {
    return product.name[this.locale()] || product.name.en;
  }
}
