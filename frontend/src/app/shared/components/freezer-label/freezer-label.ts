import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

// Marks a cart or order line taken from freezer stock.
@Component({
  selector: 'app-freezer-label',
  imports: [TranslatePipe],
  template: `{{ 'CART.FROM_FREEZER' | translate }}`,
  styleUrl: './freezer-label.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FreezerLabel {}
