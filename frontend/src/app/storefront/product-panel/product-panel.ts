import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../shared/locale';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { ImageGallery } from '../image-gallery/image-gallery';
import { ProductAllergens } from '../product-allergens/product-allergens';
import { CakeSelection } from '../shop-view';

@Component({
  selector: 'app-product-panel',
  imports: [RouterLink, TranslatePipe, BilingualPipe, AddToCart, ImageGallery, ProductAllergens],
  templateUrl: './product-panel.html',
  styleUrl: './product-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPanel {
  readonly selection = input.required<CakeSelection>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly locale = injectLocale();
  protected readonly product = computed(() => this.selection().product);
  protected readonly name = computed(() => this.product().name[this.locale()]);

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  // The content fills the dialog, so only a click on the backdrop targets the dialog itself.
  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
