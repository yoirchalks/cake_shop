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
import { injectLocale } from '../../shared/locale';
import { FREEZER_DISCOUNT_PERCENT, Product } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { CartService } from '../../shared/services/cart.service';
import { ShopService } from '../../shared/services/shop.service';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { ProductPrice } from '../product-price/product-price';

type LoadState = 'loading' | 'ready' | 'error';

const CAKES_PER_SHELF = 3;

@Component({
  selector: 'app-freezer',
  imports: [NgOptimizedImage, RouterLink, TranslatePipe, BilingualPipe, AddToCart, ProductPrice],
  templateUrl: './freezer.html',
  styleUrl: './freezer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Freezer {
  private readonly shop = inject(ShopService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cart = inject(CartService);
  protected readonly locale = injectLocale();
  protected readonly percent = FREEZER_DISCOUNT_PERCENT;

  protected readonly products = signal<Product[]>([]);
  protected readonly state = signal<LoadState>('loading');
  protected readonly shelves = computed(() => {
    const frozen = this.products().filter((product) => product.inFreezer);
    const shelves: Product[][] = [];
    for (let start = 0; start < frozen.length; start += CAKES_PER_SHELF) {
      shelves.push(frozen.slice(start, start + CAKES_PER_SHELF));
    }
    return shelves;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.shop
      .products()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.cart.syncWithCatalog(products);
          this.state.set('ready');
        },
        error: () => this.state.set('error'),
      });
  }
}
