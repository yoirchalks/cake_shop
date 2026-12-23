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
import {
  CatalogSort,
  matchesCatalogFilters,
  sortCatalog,
  TagMatch,
} from '../shared/catalog-filter';
import { CatalogFilters } from '../shared/components/catalog-filters/catalog-filters';
import { injectLocale } from '../shared/locale';
import { Product } from '../shared/models/order';
import { CartService } from '../shared/services/cart.service';
import { ShopService } from '../shared/services/shop.service';
import { ProductCard } from './product-card/product-card';

type LoadState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-storefront',
  imports: [TranslatePipe, RouterLink, ProductCard, CatalogFilters],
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
  protected readonly query = signal('');
  protected readonly size = signal('');
  protected readonly category = signal('');
  protected readonly tags = signal<readonly string[]>([]);
  protected readonly tagMatch = signal<TagMatch>('all');
  protected readonly sort = signal<CatalogSort>('default');
  private readonly locale = injectLocale();
  protected readonly filtered = computed(() => {
    const filters = {
      query: this.query(),
      size: this.size(),
      category: this.category(),
      tags: this.tags(),
      tagMatch: this.tagMatch(),
    };
    const matches = this.products().filter((product) => matchesCatalogFilters(product, filters));
    return sortCatalog(matches, this.sort(), this.locale());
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
