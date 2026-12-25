import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { CartService } from '../../shared/services/cart.service';
import { ShopService } from '../../shared/services/shop.service';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { ImageGallery } from '../image-gallery/image-gallery';
import { ProductAllergens } from '../product-allergens/product-allergens';
import { ProductPrice } from '../product-price/product-price';
import { ProductReviews } from '../product-reviews/product-reviews';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

@Component({
  selector: 'app-product-page',
  imports: [
    RouterLink,
    TranslatePipe,
    BilingualPipe,
    AddToCart,
    ImageGallery,
    ProductAllergens,
    ProductReviews,
    ProductPrice,
  ],
  templateUrl: './product-page.html',
  styleUrl: './product-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPage {
  private readonly shop = inject(ShopService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cart = inject(CartService);

  protected readonly locale = injectLocale();
  protected readonly product = signal<Product | null>(null);
  protected readonly state = signal<LoadState>('loading');
  protected readonly name = computed(() => this.product()?.name[this.locale()] ?? '');
  private readonly slug = signal('');

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('slug') ?? ''),
        takeUntilDestroyed(),
      )
      .subscribe((slug) => {
        this.slug.set(slug);
        this.load();
      });
  }

  protected load(): void {
    this.state.set('loading');
    this.shop
      .product(this.slug())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          this.state.set('ready');
        },
        error: (error: unknown) =>
          this.state.set(
            error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound
              ? 'not-found'
              : 'error',
          ),
      });
  }
}
