import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import {
  AdminCatalogService,
  INGREDIENT_UNITS,
  IngredientUnit,
  Product,
} from '../../admin-catalog.service';

@Component({
  selector: 'app-recipe-card',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './recipe-card.html',
  styleUrls: ['../../admin-panel.css', './recipe-card.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeCard {
  readonly product = input.required<Product>();

  private readonly catalog = inject(AdminCatalogService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly units = INGREDIENT_UNITS;

  protected readonly ingredients = computed(() => this.catalog.recipes()[this.product().id] ?? []);

  protected readonly duplicateError = signal(false);

  protected readonly form = this.formBuilder.group({
    nameEn: ['', Validators.required],
    nameHe: ['', Validators.required],
    quantity: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    unit: this.formBuilder.control<IngredientUnit>('g'),
  });

  protected unitKey(unit: IngredientUnit): string {
    return `ADMIN.RECIPES.UNITS.${unit}`;
  }

  protected addIngredient(): void {
    this.duplicateError.set(false);
    const { nameEn, nameHe, quantity, unit } = this.form.getRawValue();
    if (this.form.invalid || !nameEn.trim() || !nameHe.trim() || !quantity || quantity <= 0) {
      this.form.markAllAsTouched();
      return;
    }

    const added = this.catalog.addIngredient(this.product().id, {
      nameEn: nameEn.trim(),
      nameHe: nameHe.trim(),
      quantity,
      unit,
    });
    if (!added) {
      this.duplicateError.set(true);
      return;
    }

    this.form.reset({ nameEn: '', nameHe: '', quantity: null, unit });
  }

  protected removeIngredient(nameEn: string): void {
    this.catalog.removeIngredient(this.product().id, nameEn);
  }
}
