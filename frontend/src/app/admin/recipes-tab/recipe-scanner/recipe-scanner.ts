import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { FileSelector } from '../../../shared/components/file-selector/file-selector';
import { scanErrorKey, toJpegBase64 } from '../../../shared/scan-image';
import { RecipesService, ScannedRecipe } from '../../recipes.service';
import { INGREDIENT_UNITS, IngredientUnit, unitKey } from '../../units';
import { COMMON_INGREDIENTS } from '../common-ingredients';

export interface ScannedRecipeLine {
  nameEn: string;
  nameHe: string;
  quantity: number;
  unit: IngredientUnit;
}

export interface RecipeScanResult {
  lines: ScannedRecipeLine[];
  replace: boolean;
}

type ScanState = 'idle' | 'scanning' | 'review';

@Component({
  selector: 'app-recipe-scanner',
  imports: [ReactiveFormsModule, TranslatePipe, FileSelector],
  templateUrl: './recipe-scanner.html',
  styleUrls: ['../../admin-panel.css', './recipe-scanner.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeScanner {
  private readonly recipes = inject(RecipesService);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly saving = input(false);
  readonly applied = output<RecipeScanResult>();

  protected readonly units = INGREDIENT_UNITS;
  protected readonly unitKey = unitKey;

  protected readonly state = signal<ScanState>('idle');
  protected readonly errorKey = signal<string | null>(null);
  protected readonly duplicateNames = signal<string | null>(null);
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly imageBase64 = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    replace: [false],
    lines: this.formBuilder.array([this.createLine()]),
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.revokePreview());
  }

  protected get lines() {
    return this.form.controls.lines;
  }

  protected async onFileSelected(file: File): Promise<void> {
    this.errorKey.set(null);
    this.duplicateNames.set(null);
    this.state.set('idle');
    this.revokePreview();
    this.imageBase64.set(null);
    this.previewUrl.set(URL.createObjectURL(file));
    try {
      this.imageBase64.set(await toJpegBase64(file));
    } catch {
      this.errorKey.set('SCAN.IMAGE_FAILED');
    }
  }

  protected scan(): void {
    const image = this.imageBase64();
    if (!image) {
      return;
    }
    this.errorKey.set(null);
    this.state.set('scanning');
    this.recipes
      .scan(image)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (recipe) => {
          this.fillForm(recipe);
          this.state.set('review');
        },
        error: (error: unknown) => {
          this.errorKey.set(scanErrorKey(error, 'ADMIN.RECIPES.SCAN.SCAN_FAILED'));
          this.state.set('idle');
        },
      });
  }

  protected addLine(): void {
    this.lines.push(this.createLine());
  }

  protected removeLine(index: number): void {
    this.lines.removeAt(index);
  }

  protected apply(): void {
    this.duplicateNames.set(null);
    const selected = this.lines.controls.filter((line) => line.controls.selected.value);
    if (selected.length === 0) {
      this.errorKey.set('ADMIN.RECIPES.SCAN.NONE_SELECTED');
      return;
    }
    if (selected.some((line) => line.invalid)) {
      selected.forEach((line) => line.markAllAsTouched());
      this.errorKey.set('ADMIN.RECIPES.SCAN.INCOMPLETE');
      return;
    }

    const lines = selected.map((line) => {
      const { nameEn, nameHe, quantity, unit } = line.getRawValue();
      return {
        nameEn: nameEn.trim(),
        nameHe: nameHe.trim(),
        quantity: quantity ?? 0,
        unit: unit ?? 'g',
      };
    });
    const duplicates = findDuplicateNames(lines.map((line) => line.nameEn));
    if (duplicates.length) {
      this.errorKey.set(null);
      this.duplicateNames.set(duplicates.join(', '));
      return;
    }

    this.errorKey.set(null);
    this.applied.emit({ lines, replace: this.form.controls.replace.value });
  }

  // Called by the recipes tab once the recipe has been saved.
  reset(): void {
    this.revokePreview();
    this.imageBase64.set(null);
    this.errorKey.set(null);
    this.duplicateNames.set(null);
    this.lines.clear();
    this.form.reset();
    this.state.set('idle');
  }

  protected discard(): void {
    this.reset();
  }

  private fillForm(recipe: ScannedRecipe): void {
    this.lines.clear();
    for (const ingredient of recipe.ingredients) {
      // The model translates less reliably than it reads Hebrew, so known Hebrew names win.
      const nameEn = commonNameEnFor(ingredient.nameHe) ?? ingredient.nameEn;
      this.lines.push(
        this.createLine(nameEn, ingredient.nameHe, ingredient.quantity, ingredient.unit),
      );
    }
    if (recipe.ingredients.length === 0) {
      this.lines.push(this.createLine());
    }
    this.form.controls.replace.setValue(false);
  }

  private createLine(
    nameEn = '',
    nameHe = '',
    quantity: number | null = null,
    unit: IngredientUnit | null = null,
  ) {
    return this.formBuilder.group({
      selected: [true],
      nameEn: [nameEn, Validators.required],
      nameHe: [nameHe, Validators.required],
      quantity: this.formBuilder.control<number | null>(quantity, [
        Validators.required,
        Validators.min(0.001),
      ]),
      unit: this.formBuilder.control<IngredientUnit | null>(unit, Validators.required),
    });
  }

  private revokePreview(): void {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewUrl.set(null);
    }
  }
}

function commonNameEnFor(nameHe: string): string | undefined {
  const name = nameHe.trim();
  return COMMON_INGREDIENTS.find((ingredient) => ingredient.nameHe === name)?.nameEn;
}

function findDuplicateNames(names: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const name of names) {
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) {
      duplicates.add(name);
    }
    seen.add(key);
  }
  return [...duplicates];
}
