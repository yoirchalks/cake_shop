import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Product } from '../shared/models/order';
import { CartService } from '../shared/services/cart.service';
import { ShopService } from '../shared/services/shop.service';
import { ProductCard } from './product-card/product-card';

type LoadState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-storefront',
  imports: [TranslatePipe, RouterLink, ProductCard],
  templateUrl: './storefront.html',
  styleUrl: './storefront.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Storefront {
  private readonly shop = inject(ShopService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cart = inject(CartService);

  protected readonly products = signal<Product[]>([]);
  protected readonly state = signal<LoadState>('loading');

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
