import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { CakeSelection } from '../shop-view';

@Component({
  selector: 'app-feature-cake',
  imports: [NgOptimizedImage, TranslatePipe, AddToCart],
  templateUrl: './feature-cake.html',
  styleUrl: './feature-cake.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeatureCake {
  readonly product = input.required<Product>();
  readonly opened = output<CakeSelection>();

  private readonly locale = injectLocale();
  protected readonly name = computed(() => this.product().name[this.locale()]);
  protected readonly description = computed(() => this.product().description[this.locale()]);

  protected open(): void {
    this.opened.emit({ product: this.product(), fromFreezer: false });
  }
}
