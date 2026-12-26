import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { CatalogShelf } from '../catalog-shelves';
import { CakeSelection } from '../shop-view';

@Component({
  selector: 'app-quick-order',
  imports: [NgOptimizedImage, TranslatePipe, BilingualPipe, AddToCart],
  templateUrl: './quick-order.html',
  styleUrl: './quick-order.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickOrder {
  readonly shelves = input.required<readonly CatalogShelf[]>();
  readonly opened = output<CakeSelection>();

  protected readonly locale = injectLocale();

  protected open(product: Product): void {
    this.opened.emit({ product, fromFreezer: false });
  }

  protected goTo(heading: HTMLElement): void {
    heading.focus({ preventScroll: true });
    heading.scrollIntoView();
  }
}
