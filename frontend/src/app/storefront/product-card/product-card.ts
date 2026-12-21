import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { allergenKey } from '../../shared/allergens';
import { QuantityStepper } from '../../shared/components/quantity-stepper/quantity-stepper';
import { injectLocale } from '../../shared/locale';
import { Product } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { CartService } from '../../shared/services/cart.service';

@Component({
  selector: 'app-product-card',
  imports: [NgOptimizedImage, TranslatePipe, BilingualPipe, QuantityStepper],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  private readonly cart = inject(CartService);

  readonly product = input.required<Product>();
  readonly priority = input(false);

  protected readonly locale = injectLocale();
  protected readonly allergenKey = allergenKey;
  protected readonly quantity = computed(() => this.cart.quantityOf(this.product().id));
  protected readonly name = computed(() => this.product().name[this.locale()]);

  protected add(): void {
    this.cart.add(this.product());
  }

  protected setQuantity(quantity: number): void {
    this.cart.setQuantity(this.product(), quantity);
  }
}
