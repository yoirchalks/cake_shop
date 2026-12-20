import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

interface Recipe {
  product: string;
  ingredient: string;
  quantity: number;
  unit: string;
}

@Component({
  selector: 'app-recipes-tab',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './recipes-tab.html',
  styleUrls: ['../admin-panel.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipesTab {
  protected readonly recipes = signal<Recipe[]>([
    { product: 'Chocolate Celebration Cake', ingredient: 'Flour', quantity: 320, unit: 'g' },
    { product: 'Chocolate Celebration Cake', ingredient: 'Chocolate', quantity: 240, unit: 'g' },
  ]);

  protected recipeDraft = {
    product: '',
    ingredient: '',
    quantity: null as number | null,
    unit: '',
  };

  protected addRecipe(): void {
    const { product, ingredient, quantity, unit } = this.recipeDraft;
    if (
      !product.trim() ||
      !ingredient.trim() ||
      !unit.trim() ||
      quantity === null ||
      quantity <= 0
    ) {
      return;
    }

    this.recipes.update((recipes) => [
      ...recipes,
      { product: product.trim(), ingredient: ingredient.trim(), quantity, unit: unit.trim() },
    ]);
    this.recipeDraft = { product: '', ingredient: '', quantity: null, unit: '' };
  }
}
