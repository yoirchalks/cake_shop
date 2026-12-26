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
import {
  CatalogSort,
  matchesCatalogFilters,
  sortCatalog,
  TagMatch,
} from '../shared/catalog-filter';
import { CatalogFilters } from '../shared/components/catalog-filters/catalog-filters';
import { injectLocale } from '../shared/locale';
import { Product } from '../shared/models/order';
import { PanSize } from '../shared/pan-sizes';
import { CartService } from '../shared/services/cart.service';
import { PanSizesService } from '../shared/services/pan-sizes.service';
import { ShopService } from '../shared/services/shop.service';
import { ProductCard } from './product-card/product-card';

type LoadState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-storefront',
  imports: [NgOptimizedImage, TranslatePipe, RouterLink, ProductCard, CatalogFilters],
  templateUrl: './storefront.html',
  styleUrl: './storefront.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Storefront {
  private readonly shop = inject(ShopService);
  private readonly panSizes = inject(PanSizesService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cart = inject(CartService);

  protected readonly products = signal<Product[]>([]);
  protected readonly pans = signal<PanSize[]>([]);
  protected readonly state = signal<LoadState>('loading');
  protected readonly query = signal('');
  protected readonly size = signal('');
  protected readonly category = signal('');
  protected readonly tags = signal<readonly string[]>([]);
  protected readonly tagMatch = signal<TagMatch>('all');
  protected readonly sort = signal<CatalogSort>('default');
  protected readonly locale = injectLocale();
  protected readonly hasFreezerCakes = computed(() =>
    this.products().some((product) => product.freezerStock > 0),
  );
  protected readonly filtered = computed(() => {
    const filters = {
      query: this.query(),
      size: this.size(),
      category: this.category(),
      tags: this.tags(),
      tagMatch: this.tagMatch(),
    };
    const pans = this.pans();
    const matches = this.products().filter((product) =>
      matchesCatalogFilters(product, filters, pans),
    );
    return sortCatalog(matches, this.sort(), this.locale());
  });

  private readonly browsing = computed(
    () =>
      !this.query().trim() &&
      !this.size() &&
      !this.category() &&
      !this.tags().length &&
      this.sort() === 'default',
  );
  // One large cake opens the shop; any search, filter or sort shows its results as an even grid.
  protected readonly leadCake = computed(() => {
    if (!this.browsing()) return null;
    const products = this.products();
    return products.find((product) => product.featured) ?? products[0] ?? null;
  });
  protected readonly gridCakes = computed(() => {
    const lead = this.leadCake();
    return this.filtered().filter((product) => product !== lead);
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    // Without pan names the size filter only offers "Other", so the catalog still works.
    this.panSizes
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (pans) => this.pans.set(pans), error: () => this.pans.set([]) });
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
