import { NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { skip } from 'rxjs';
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
import { BilingualPipe } from '../shared/pipes/bilingual';
import { CartService } from '../shared/services/cart.service';
import { PanSizesService } from '../shared/services/pan-sizes.service';
import { ShopService } from '../shared/services/shop.service';
import { catalogShelves } from './catalog-shelves';
import { CategoryTiles } from './category-tiles/category-tiles';
import { FeatureCake } from './feature-cake/feature-cake';
import { ProductCard } from './product-card/product-card';
import { ProductPanel } from './product-panel/product-panel';
import { ProductShelf } from './product-shelf/product-shelf';
import { QuickOrder } from './quick-order/quick-order';
import { ShopToolbar } from './shop-toolbar/shop-toolbar';
import { CakeSelection, parseShopView } from './shop-view';

type LoadState = 'loading' | 'ready' | 'error';

// The freezer follows this many category shelves, or all of them in a smaller shop.
const SHELVES_BEFORE_FREEZER = 3;

@Component({
  selector: 'app-storefront',
  imports: [
    NgOptimizedImage,
    TranslatePipe,
    BilingualPipe,
    RouterLink,
    CatalogFilters,
    CategoryTiles,
    FeatureCake,
    ProductCard,
    ProductPanel,
    ProductShelf,
    QuickOrder,
    ShopToolbar,
  ],
  templateUrl: './storefront.html',
  styleUrl: './storefront.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Storefront {
  private readonly shop = inject(ShopService);
  private readonly panSizes = inject(PanSizesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cart = inject(CartService);
  private readonly catalog = viewChild.required<ElementRef<HTMLElement>>('catalog');
  // The view and category live in the URL, so the back button and shared links work.
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly products = signal<Product[]>([]);
  protected readonly pans = signal<PanSize[]>([]);
  protected readonly state = signal<LoadState>('loading');
  protected readonly selection = signal<CakeSelection | null>(null);
  protected readonly view = computed(() => parseShopView(this.params().get('view')));
  protected readonly category = computed(() => this.params().get('category') ?? '');
  protected readonly query = signal('');
  protected readonly size = signal('');
  protected readonly tags = signal<readonly string[]>([]);
  protected readonly tagMatch = signal<TagMatch>('all');
  protected readonly sort = signal<CatalogSort>('default');
  protected readonly locale = injectLocale();
  protected readonly freezerCakes = computed(() =>
    this.products().filter((product) => product.freezerStock > 0),
  );
  protected readonly favourites = computed(() =>
    this.products().filter((product) => product.featured),
  );
  protected readonly featureCake = computed(() => this.favourites()[0] ?? this.products()[0]);
  protected readonly shelves = computed(() => catalogShelves(this.products(), this.locale()));
  protected readonly freezerPosition = computed(
    () => Math.min(SHELVES_BEFORE_FREEZER, this.shelves().length) - 1,
  );
  // The filters are only shown with all products, so the quick menu follows the search alone.
  protected readonly quickShelves = computed(() => {
    const filters = {
      query: this.query(),
      size: '',
      category: '',
      tags: [],
      tagMatch: 'all',
    } as const;
    const matches = this.products().filter((product) =>
      matchesCatalogFilters(product, filters, this.pans()),
    );
    return catalogShelves(matches, this.locale());
  });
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

  constructor() {
    this.load();
    this.route.queryParamMap
      .pipe(skip(1), takeUntilDestroyed())
      .subscribe(() => {
        // The shelves are never filtered, so a leftover search would be misleading there.
        if (this.view() === 'discover') this.query.set('');
        this.scrollToCatalog();
      });
  }

  protected search(query: string): void {
    this.query.set(query);
    if (query.trim() && this.view() === 'discover') this.navigate({ view: 'all' });
  }

  protected showCategory(category: string): void {
    this.navigate({ view: 'all', category: category || null });
  }

  private navigate(queryParams: Params): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams });
  }

  // Opening a view from far down the page would otherwise land in the middle of it.
  private scrollToCatalog(): void {
    afterNextRender(
      () => {
        const catalog = this.catalog().nativeElement;
        if (catalog.getBoundingClientRect().top < 0) catalog.scrollIntoView();
      },
      { injector: this.injector },
    );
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
