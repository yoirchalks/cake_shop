import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { Allergen, allergenKey, ALLERGENS } from '../../shared/allergens';
import { adminErrorKey } from '../../shared/api-error';
import { Ingredient, IngredientChanges, IngredientsService } from '../ingredients.service';
import { CUP_ML, IngredientUnit, ML_PER_VOLUME_UNIT, unitKey, VOLUME_UNITS } from '../units';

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
  private readonly api = inject(IngredientsService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly list = signal<Ingredient[]>([]);
  private readonly chosenMeasures = signal<Record<string, IngredientUnit>>({});

  protected readonly measures = VOLUME_UNITS;
  protected readonly allergenOptions = ALLERGENS;
  protected readonly unitKey = unitKey;
  protected readonly allergenKey = allergenKey;
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly saveErrorKey = signal<string | null>(null);
  protected readonly editingId = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);

  protected readonly ingredients = computed(() => {
    const chosen = this.chosenMeasures();
    return this.list().map((ingredient) => {
      const measure = chosen[ingredient.id] ?? DEFAULT_MEASURE;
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

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadFailed.set(false);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ingredients) => {
          this.list.set(ingredients);
          this.loaded.set(true);
        },
        error: () => this.loadFailed.set(true),
      });
  }

  protected setMeasure(id: string, event: Event): void {
    const measure = (event.target as HTMLSelectElement).value as IngredientUnit;
    this.chosenMeasures.update((measures) => ({ ...measures, [id]: measure }));
  }

  protected setDensity(ingredient: Ingredient, measure: IngredientUnit, event: Event): void {
    const input = event.target as HTMLInputElement;
    const restore = () => {
      input.value =
        ingredient.gramsPerCup === null
          ? ''
          : String(fromGramsPerCup(ingredient.gramsPerCup, measure));
    };
    if (input.value === '') {
      this.patch(ingredient.id, { gramsPerCup: null }, restore);
      return;
    }

    const grams = input.valueAsNumber;
    if (!Number.isFinite(grams) || grams <= 0) {
      restore();
      this.saveErrorKey.set('ADMIN.INGREDIENTS.DENSITY_INVALID');
      return;
    }
    this.patch(ingredient.id, { gramsPerCup: (grams * CUP_ML) / mlPer(measure) }, restore);
  }

  protected toggleEditing(id: string): void {
    this.editingId.update((current) => (current === id ? null : id));
  }

  protected toggleAllergen(ingredient: Ingredient, allergen: Allergen, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const allergens = ALLERGENS.filter((item) =>
      item === allergen ? checked : ingredient.allergens.includes(item),
    );
    this.patch(ingredient.id, { allergens });
  }

  protected deleteIngredient(ingredient: Ingredient): void {
    const question = this.translate.instant('ADMIN.INGREDIENTS.DELETE_CONFIRM', {
      name: ingredient.name.en,
    });
    if (confirm(question)) {
      this.run(ingredient.id, this.api.remove(ingredient.id), () =>
        this.list.update((list) => list.filter((item) => item.id !== ingredient.id)),
      );
    }
  }

  private patch(id: string, changes: IngredientChanges, onError?: () => void): void {
    this.run(
      id,
      this.api.update(id, changes),
      (updated) =>
        this.list.update((list) => list.map((item) => (item.id === id ? updated : item))),
      onError,
    );
  }

  private run<T>(
    id: string,
    request: Observable<T>,
    onDone: (result: T) => void,
    onError?: () => void,
  ): void {
    this.busyId.set(id);
    this.saveErrorKey.set(null);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        onDone(result);
        this.busyId.set(null);
      },
      error: (error: unknown) => {
        this.saveErrorKey.set(adminErrorKey(error, 'ADMIN.INGREDIENTS.SAVE_ERROR'));
        this.busyId.set(null);
        onError?.();
      },
    });
  }
}

function mlPer(measure: IngredientUnit): number {
  return ML_PER_VOLUME_UNIT[measure] ?? CUP_ML;
}

function fromGramsPerCup(gramsPerCup: number, measure: IngredientUnit): number {
  return (gramsPerCup * mlPer(measure)) / CUP_ML;
}
