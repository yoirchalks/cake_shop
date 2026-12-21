import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MAX_CART_QUANTITY } from '../../services/cart.service';

@Component({
  selector: 'app-quantity-stepper',
  imports: [TranslatePipe],
  templateUrl: './quantity-stepper.html',
  styleUrl: './quantity-stepper.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuantityStepper {
  readonly quantity = input.required<number>();
  // Names the item in the buttons' accessible labels.
  readonly itemName = input.required<string>();
  readonly quantityChange = output<number>();

  protected readonly max = MAX_CART_QUANTITY;

  protected step(by: number): void {
    this.quantityChange.emit(this.quantity() + by);
  }
}
