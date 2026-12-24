import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { allergenKey } from '../../shared/allergens';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';

@Component({
  selector: 'app-product-allergens',
  imports: [TranslatePipe, BilingualPipe],
  templateUrl: './product-allergens.html',
  styleUrl: './product-allergens.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductAllergens {
  readonly product = input.required<Product>();

  protected readonly locale = injectLocale();
  protected readonly allergenKey = allergenKey;
}
