import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { CakeSelection } from '../shop-view';

@Component({
  selector: 'app-product-card',
  imports: [NgOptimizedImage, TranslatePipe, AddToCart],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly fromFreezer = input(false);
  readonly opened = output<CakeSelection>();

  private readonly locale = injectLocale();
  protected readonly name = computed(() => this.product().name[this.locale()]);
  protected readonly href = computed(() => `/shop/${encodeURIComponent(this.product().slug)}`);

  // Modified clicks still open the cake's own page in a new tab or window.
  protected open(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.opened.emit({ product: this.product(), fromFreezer: this.fromFreezer() });
  }
}
