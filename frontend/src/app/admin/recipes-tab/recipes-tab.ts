import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AdminCatalogService } from '../admin-catalog.service';
import { RecipeCard } from './recipe-card/recipe-card';

@Component({
  selector: 'app-recipes-tab',
  imports: [TranslatePipe, RecipeCard],
  templateUrl: './recipes-tab.html',
  styleUrls: ['../admin-panel.css', './recipes-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipesTab {
  protected readonly products = inject(AdminCatalogService).products;

  private readonly selectedId = signal<string | null>(null);

  protected readonly selectedProduct = computed(() => {
    const products = this.products();
    return products.find((product) => product.id === this.selectedId()) ?? products[0];
  });

  protected selectProduct(id: string): void {
    this.selectedId.set(id);
  }
}
