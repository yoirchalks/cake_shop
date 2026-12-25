import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Product } from '../../shared/models/order';

@Component({
  selector: 'app-product-price',
  imports: [TranslatePipe],
  templateUrl: './product-price.html',
  styleUrl: './product-price.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPrice {
  readonly product = input.required<Pick<Product, 'priceNis' | 'regularPriceNis' | 'inFreezer'>>();
}
