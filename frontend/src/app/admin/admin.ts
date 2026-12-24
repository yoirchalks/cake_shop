import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../shared/locale';
import { LocalDatePipe } from '../shared/pipes/local-date';
import { ShopService } from '../shared/services/shop.service';
import { AccountingTab } from './accounting-tab/accounting-tab';
import { IngredientsTab } from './ingredients-tab/ingredients-tab';
import { OrdersTab } from './orders-tab/orders-tab';
import { ProductsTab } from './products-tab/products-tab';
import { RecipesTab } from './recipes-tab/recipes-tab';
import { ReviewsTab } from './reviews-tab/reviews-tab';
import { StreetsTab } from './streets-tab/streets-tab';

type AdminTab =
  'orders' | 'products' | 'recipes' | 'ingredients' | 'reviews' | 'streets' | 'accounting';

@Component({
  selector: 'app-admin',
  imports: [
    TranslatePipe,
    LocalDatePipe,
    OrdersTab,
    ProductsTab,
    RecipesTab,
    IngredientsTab,
    ReviewsTab,
    StreetsTab,
    AccountingTab,
  ],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Admin {
  private readonly shop = inject(ShopService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly locale = injectLocale();
  protected readonly nextFriday = signal<string | null>(null);
  protected readonly activeTab = signal<AdminTab>('orders');

  protected readonly tabs: AdminTab[] = [
    'orders',
    'products',
    'recipes',
    'ingredients',
    'reviews',
    'streets',
    'accounting',
  ];

  constructor() {
    this.shop
      .fridays()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fridays) => this.nextFriday.set(fridays[0]?.date ?? null),
        error: () => undefined,
      });
  }

  protected selectTab(tab: AdminTab): void {
    this.activeTab.set(tab);
  }
}
