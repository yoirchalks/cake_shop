import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { ALLERGENS, allergenKey } from '../../../shared/allergens';
import { adminErrorKey } from '../../../shared/api-error';
import { Ingredient, IngredientsService } from '../../ingredients.service';
import { AdminProduct } from '../../products-tab/admin-products.service';
import { RecipeLine, RecipeLineInput, RecipesService } from '../../recipes.service';
import { gramsFor, INGREDIENT_UNITS, IngredientUnit, unitKey } from '../../units';
import { COMMON_INGREDIENTS, findCommonIngredient } from '../common-ingredients';
import { RecipeScanResult, ScannedRecipeLine } from '../recipe-scanner/recipe-scanner';

function toInput({ ingredientId, quantity, unit }: RecipeLineInput): RecipeLineInput {
  return { ingredientId, quantity, unit };
}

@Component({
  selector: 'app-recipe-card',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './recipe-card.html',
  styleUrls: ['../../admin-panel.css', './recipe-card.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeCard {
  readonly product = input.required<AdminProduct>();

  private readonly recipes = inject(RecipesService);
  private readonly ingredientsApi = inject(IngredientsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly units = INGREDIENT_UNITS;
  protected readonly unitKey = unitKey;
  protected readonly allergenKey = allergenKey;

  private readonly catalog = signal<Ingredient[]>([]);
  private readonly lines = signal<RecipeLine[]>([]);
  protected readonly loading = signal(true);
  readonly saving = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly saveErrorKey = signal<string | null>(null);
  protected readonly duplicateError = signal(false);
  protected readonly incompleteError = signal(false);

  protected readonly ingredients = computed(() => {
    const byId = new Map(this.catalog().map((ingredient) => [ingredient.id, ingredient]));
    return this.lines().map((line) => ({
      ...line,
      grams: gramsFor(line.quantity, line.unit, byId.get(line.ingredientId)?.gramsPerCup ?? null),
    }));
  });

  protected readonly allergens = computed(() => {
    const ids = new Set(this.lines().map((line) => line.ingredientId));
    const present = new Set(
      this.catalog()
        .filter((ingredient) => ids.has(ingredient.id))
        .flatMap((ingredient) => ingredient.allergens),
    );
    return ALLERGENS.filter((allergen) => present.has(allergen));
  });

  protected readonly suggestions = computed(() => {
    const names = new Set(this.catalog().map((ingredient) => ingredient.name.en));
    for (const common of COMMON_INGREDIENTS) {
      names.add(common.nameEn);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  });

  protected readonly form = this.formBuilder.group({
    nameEn: ['', Validators.required],
    nameHe: ['', Validators.required],
    quantity: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    unit: this.formBuilder.control<IngredientUnit>('g'),
  });

  protected readonly datalistId = computed(() => `recipe-ingredients-${this.product().id}`);

  constructor() {
    this.ingredientsApi
      .list()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (ingredients) => this.catalog.set(ingredients),
        error: () => this.loadFailed.set(true),
      });

    toObservable(this.product)
      .pipe(
        switchMap((product) => {
          this.loading.set(true);
          this.loadFailed.set(false);
          this.duplicateError.set(false);
          this.incompleteError.set(false);
          this.saveErrorKey.set(null);
          return this.recipes.get(product.id);
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (lines) => {
          this.lines.set(lines);
          this.loading.set(false);
        },
        error: () => {
          this.loadFailed.set(true);
          this.loading.set(false);
        },
      });
  }

  protected fillKnownIngredient(): void {
    const nameEn = this.form.controls.nameEn.value;
    const nameHe = this.findIngredient(nameEn)?.name.he ?? findCommonIngredient(nameEn)?.nameHe;
    if (nameHe && !this.form.controls.nameHe.value.trim()) {
      this.form.controls.nameHe.setValue(nameHe);
    }
  }

  protected addIngredient(): void {
    this.duplicateError.set(false);
    const { nameEn, nameHe, quantity, unit } = this.form.getRawValue();
    const incomplete =
      this.form.invalid || !nameEn.trim() || !nameHe.trim() || !quantity || quantity <= 0;
    this.incompleteError.set(incomplete);
    if (incomplete) {
      this.form.markAllAsTouched();
      return;
    }

    const known = this.findIngredient(nameEn);
    if (known && this.lines().some((line) => line.ingredientId === known.id)) {
      this.duplicateError.set(true);
      return;
    }

    const ingredientId$: Observable<string> = known
      ? of(known.id)
      : this.ingredientsApi
          .create({
            nameEn: nameEn.trim(),
            nameHe: nameHe.trim(),
            gramsPerCup: findCommonIngredient(nameEn)?.gramsPerCup ?? null,
          })
          .pipe(
            map((created) => {
              this.catalog.update((catalog) => [...catalog, created]);
              return created.id;
            }),
          );

    this.save(
      ingredientId$.pipe(
        switchMap((ingredientId) =>
          this.recipes.replace(this.product().id, [
            ...this.lines().map(toInput),
            { ingredientId, quantity, unit },
          ]),
        ),
      ),
      () => this.form.reset({ nameEn: '', nameHe: '', quantity: null, unit }),
    );
  }

  protected removeIngredient(ingredientId: string): void {
    this.save(
      this.recipes.replace(
        this.product().id,
        this.lines()
          .filter((line) => line.ingredientId !== ingredientId)
          .map(toInput),
      ),
    );
  }

  // Scanned lines update matching ingredients and add the rest, unless the scan replaces the recipe.
  applyScanned(scan: RecipeScanResult, onSaved: () => void): void {
    const ingredientIds$ = forkJoin(scan.lines.map((line) => this.ingredientIdFor(line)));
    this.save(
      ingredientIds$.pipe(
        switchMap((ingredientIds) => {
          const lines = scan.replace ? [] : this.lines().map(toInput);
          scan.lines.forEach(({ quantity, unit }, index) => {
            const line = { ingredientId: ingredientIds[index], quantity, unit };
            const existing = lines.findIndex(
              (current) => current.ingredientId === line.ingredientId,
            );
            if (existing === -1) {
              lines.push(line);
            } else {
              lines[existing] = line;
            }
          });
          return this.recipes.replace(this.product().id, lines);
        }),
      ),
      onSaved,
    );
  }

  private ingredientIdFor(line: ScannedRecipeLine): Observable<string> {
    const known =
      this.findIngredient(line.nameEn) ??
      this.catalog().find((ingredient) => ingredient.name.he.trim() === line.nameHe);
    if (known) {
      return of(known.id);
    }
    return this.ingredientsApi
      .create({
        nameEn: line.nameEn,
        nameHe: line.nameHe,
        gramsPerCup: findCommonIngredient(line.nameEn)?.gramsPerCup ?? null,
      })
      .pipe(
        map((created) => {
          this.catalog.update((catalog) => [...catalog, created]);
          return created.id;
        }),
      );
  }

  private save(request: Observable<RecipeLine[]>, onSaved?: () => void): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.saveErrorKey.set(null);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (lines) => {
        this.lines.set(lines);
        this.saving.set(false);
        onSaved?.();
      },
      error: (error: unknown) => {
        this.saveErrorKey.set(adminErrorKey(error, 'ADMIN.RECIPES.SAVE_ERROR'));
        this.saving.set(false);
      },
    });
  }

  private findIngredient(nameEn: string): Ingredient | undefined {
    const name = nameEn.trim().toLocaleLowerCase();
    return this.catalog().find((ingredient) => ingredient.name.en.toLocaleLowerCase() === name);
  }
}
