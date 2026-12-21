import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { AdminProduct, AdminProductsService } from '../products-tab/admin-products.service';
import { RecipeCard } from './recipe-card/recipe-card';
import { RecipeScanResult, RecipeScanner } from './recipe-scanner/recipe-scanner';

@Component({
  selector: 'app-recipes-tab',
  imports: [TranslatePipe, RecipeCard, RecipeScanner],
  templateUrl: './recipes-tab.html',
  styleUrls: ['../admin-panel.css', './recipes-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipesTab {
  private readonly api = inject(AdminProductsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly products = signal<AdminProduct[]>([]);
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);

  private readonly selectedId = signal<string | null>(null);

  private readonly card = viewChild(RecipeCard);
  private readonly scanner = viewChild(RecipeScanner);

  protected readonly saving = computed(() => this.card()?.saving() ?? false);

  protected readonly selectedProduct = computed(() => {
    const products = this.products();
    return products.find((product) => product.id === this.selectedId()) ?? products[0];
  });

  constructor() {
    this.loadProducts();
  }

  protected loadProducts(): void {
    this.loadFailed.set(false);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.loaded.set(true);
        },
        error: () => this.loadFailed.set(true),
      });
  }

  protected selectProduct(id: string): void {
    this.selectedId.set(id);
  }

  protected applyScan(scan: RecipeScanResult): void {
    this.card()?.applyScanned(scan, () => this.scanner()?.reset());
  }
}
