import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CartService } from '../../shared/services/cart.service';
import { SHOP_VIEWS, ShopView } from '../shop-view';

@Component({
  selector: 'app-shop-toolbar',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './shop-toolbar.html',
  styleUrl: './shop-toolbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShopToolbar {
  readonly view = input.required<ShopView>();
  readonly query = input.required<string>();
  readonly queryChange = output<string>();

  protected readonly cart = inject(CartService);
  protected readonly views = SHOP_VIEWS;

  protected search(event: Event): void {
    this.queryChange.emit((event.target as HTMLInputElement).value);
  }
}
