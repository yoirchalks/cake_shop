import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { ProductAllergens } from '../product-allergens/product-allergens';
import { ProductPrice } from '../product-price/product-price';

@Component({
  selector: 'app-product-card',
  imports: [
    NgOptimizedImage,
    RouterLink,
    TranslatePipe,
    BilingualPipe,
    AddToCart,
    ProductAllergens,
    ProductPrice,
  ],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly priority = input(false);

  protected readonly locale = injectLocale();
  protected readonly name = computed(() => this.product().name[this.locale()]);
  protected readonly link = computed(() => ['/shop', this.product().slug]);
}
