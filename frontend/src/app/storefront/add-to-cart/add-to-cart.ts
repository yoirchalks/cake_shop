import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { QuantityStepper } from '../../shared/components/quantity-stepper/quantity-stepper';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { CartService, maxCartQuantity } from '../../shared/services/cart.service';

@Component({
  selector: 'app-add-to-cart',
  imports: [TranslatePipe, QuantityStepper],
  templateUrl: './add-to-cart.html',
  styleUrl: './add-to-cart.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddToCart {
  private readonly cart = inject(CartService);
  private readonly locale = injectLocale();

  readonly product = input.required<Product>();
  readonly fromFreezer = input(false);

  protected readonly quantity = computed(() =>
    this.cart.quantityOf(this.product().id, this.fromFreezer()),
  );
  protected readonly max = computed(() => maxCartQuantity(this.product(), this.fromFreezer()));
  protected readonly name = computed(() => this.product().name[this.locale()]);

  protected add(): void {
    this.cart.add(this.product(), this.fromFreezer());
  }

  protected setQuantity(quantity: number): void {
    this.cart.setQuantity(this.product(), quantity, this.fromFreezer());
  }
}
