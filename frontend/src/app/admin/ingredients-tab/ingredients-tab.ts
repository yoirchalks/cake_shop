import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import {
  AdminCatalogService,
  CUP_ML,
  IngredientUnit,
  ML_PER_VOLUME_UNIT,
  VOLUME_UNITS,
} from '../admin-catalog.service';

const DEFAULT_MEASURE: IngredientUnit = 'cup';
const DISPLAY_PRECISION = 100;

@Component({
  selector: 'app-ingredients-tab',
  imports: [TranslatePipe],
  templateUrl: './ingredients-tab.html',
  styleUrls: ['../admin-panel.css', './ingredients-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IngredientsTab {
  private readonly catalog = inject(AdminCatalogService);

  private readonly chosenMeasures = signal<Record<string, IngredientUnit>>({});

  protected readonly measures = VOLUME_UNITS;

  protected readonly ingredients = computed(() => {
    const chosen = this.chosenMeasures();
    return this.catalog.usedIngredients().map((ingredient) => {
      const measure = chosen[ingredient.nameEn] ?? ingredient.volumeUnit ?? DEFAULT_MEASURE;
      return {
        ...ingredient,
        measure,
        gramsPerMeasure:
          ingredient.gramsPerCup === null
            ? null
            : Math.round(fromGramsPerCup(ingredient.gramsPerCup, measure) * DISPLAY_PRECISION) /
              DISPLAY_PRECISION,
      };
    });
  });

  protected unitKey(unit: IngredientUnit): string {
    return `ADMIN.RECIPES.UNITS.${unit}`;
  }

  protected setMeasure(nameEn: string, event: Event): void {
    const measure = (event.target as HTMLSelectElement).value as IngredientUnit;
    this.chosenMeasures.update((measures) => ({ ...measures, [nameEn]: measure }));
  }

  protected setDensity(nameEn: string, measure: IngredientUnit, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '') {
      this.catalog.setDensity(nameEn, null);
      return;
    }

    const grams = input.valueAsNumber;
    if (!Number.isFinite(grams) || grams <= 0) {
      const current = this.catalog.densityOf(nameEn);
      input.value = current === null ? '' : String(fromGramsPerCup(current, measure));
      return;
    }

    this.catalog.setDensity(nameEn, (grams * CUP_ML) / mlPer(measure));
  }
}

function mlPer(measure: IngredientUnit): number {
  return ML_PER_VOLUME_UNIT[measure] ?? CUP_ML;
}

function fromGramsPerCup(gramsPerCup: number, measure: IngredientUnit): number {
  return (gramsPerCup * mlPer(measure)) / CUP_ML;
}
