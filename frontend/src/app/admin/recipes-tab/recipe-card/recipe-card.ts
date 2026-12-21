import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import {
  AdminCatalogService,
  CUP_ML,
  INGREDIENT_UNITS,
  IngredientUnit,
  ML_PER_VOLUME_UNIT,
  Product,
} from '../../admin-catalog.service';
import { COMMON_INGREDIENTS } from '../common-ingredients';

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

  protected readonly commonIngredients = COMMON_INGREDIENTS;

  protected readonly ingredients = computed(() =>
    (this.catalog.recipes()[this.product().id] ?? []).map((ingredient) => {
      const mlPerUnit = ML_PER_VOLUME_UNIT[ingredient.unit];
      return {
        ...ingredient,
        grams:
          mlPerUnit && ingredient.gramsPerCup
            ? Math.round(((ingredient.quantity * mlPerUnit) / CUP_ML) * ingredient.gramsPerCup)
            : null,
      };
    }),
  );

  protected readonly duplicateError = signal(false);

  protected readonly form = this.formBuilder.group({
    nameEn: ['', Validators.required],
    nameHe: ['', Validators.required],
    quantity: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    unit: this.formBuilder.control<IngredientUnit>('g'),
    gramsPerCup: this.formBuilder.control<number | null>(null, Validators.min(0)),
  });

  protected readonly datalistId = computed(() => `common-ingredients-${this.product().id}`);

  protected unitKey(unit: IngredientUnit): string {
    return `ADMIN.RECIPES.UNITS.${unit}`;
  }

  protected fillKnownIngredient(): void {
    const nameEn = this.form.controls.nameEn.value.trim().toLocaleLowerCase();
    const known =
      this.catalog.findIngredient(nameEn) ??
      COMMON_INGREDIENTS.find((ingredient) => ingredient.nameEn.toLocaleLowerCase() === nameEn);
    if (!known) {
      return;
    }

    const { nameHe, gramsPerCup } = this.form.controls;
    if (!nameHe.value.trim()) {
      nameHe.setValue(known.nameHe);
    }
    if (gramsPerCup.value === null) {
      gramsPerCup.setValue(known.gramsPerCup);
    }
  }

  protected addIngredient(): void {
    this.duplicateError.set(false);
    const { nameEn, nameHe, quantity, unit, gramsPerCup } = this.form.getRawValue();
    if (this.form.invalid || !nameEn.trim() || !nameHe.trim() || !quantity || quantity <= 0) {
      this.form.markAllAsTouched();
      return;
    }

    const added = this.catalog.addIngredient(this.product().id, {
      nameEn: nameEn.trim(),
      nameHe: nameHe.trim(),
      quantity,
      unit,
      gramsPerCup: gramsPerCup || null,
    });
    if (!added) {
      this.duplicateError.set(true);
      return;
    }

    this.form.reset({ nameEn: '', nameHe: '', quantity: null, unit, gramsPerCup: null });
  }

  protected removeIngredient(nameEn: string): void {
    this.catalog.removeIngredient(this.product().id, nameEn);
  }
}
