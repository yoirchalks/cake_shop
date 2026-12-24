import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { adminErrorKey, apiErrorCode } from '../../../shared/api-error';
import { injectLocale } from '../../../shared/locale';
import { PAN_SHAPES, PanShape, PanSize } from '../../../shared/pan-sizes';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import { PanSizesService } from '../../../shared/services/pan-sizes.service';
import { PanDiagram } from '../pan-diagram/pan-diagram';

type DimensionField = 'widthCm' | 'lengthCm' | 'heightCm';

const MAX_PAN_CM = 100;

function emptyDraft() {
  return {
    nameEn: '',
    nameHe: '',
    shape: 'round' as PanShape,
    widthCm: null as number | null,
    lengthCm: null as number | null,
    heightCm: null as number | null,
  };
}

function validCm(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value > 0 && value <= MAX_PAN_CM;
}

@Component({
  selector: 'app-pan-size-manager',
  imports: [TranslatePipe, BilingualPipe, PanDiagram],
  templateUrl: './pan-size-manager.html',
  styleUrls: ['../../admin-panel.css', './pan-size-manager.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanSizeManager {
  private readonly api = inject(PanSizesService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pans = input.required<readonly PanSize[]>();
  readonly added = output<PanSize>();
  readonly removed = output<PanSize>();

  protected readonly locale = injectLocale();
  protected readonly shapes = PAN_SHAPES;
  protected readonly maxCm = MAX_PAN_CM;
  protected readonly draft = signal(emptyDraft());
  protected readonly saving = signal(false);
  protected readonly busyId = signal<string | null>(null);
  protected readonly formErrorKey = signal<string | null>(null);
  protected readonly listErrorKey = signal<string | null>(null);
  protected readonly isRect = computed(() => this.draft().shape === 'rect');

  // Null until the dimensions are complete, so the diagram only draws a real pan.
  protected readonly preview = computed<PanSize | null>(() => {
    const { shape, widthCm, heightCm, nameEn, nameHe } = this.draft();
    const lengthCm = shape === 'rect' ? this.draft().lengthCm : widthCm;
    if (!validCm(widthCm) || !validCm(lengthCm) || !validCm(heightCm)) {
      return null;
    }
    return {
      id: 'preview',
      name: { en: nameEn, he: nameHe },
      shape,
      widthCm,
      lengthCm,
      heightCm,
      label: '',
    };
  });

  protected setName(field: 'nameEn' | 'nameHe', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected setShape(event: Event): void {
    const shape = (event.target as HTMLSelectElement).value as PanShape;
    this.draft.update((draft) => ({ ...draft, shape }));
  }

  protected setDimension(field: DimensionField, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value === '' ? null : input.valueAsNumber;
    this.draft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.saving()) {
      return;
    }
    const pan = this.preview();
    const name = { en: this.draft().nameEn.trim(), he: this.draft().nameHe.trim() };
    if (!pan || !name.en || !name.he) {
      this.formErrorKey.set('ADMIN.PAN_SIZES.FIELDS_ERROR');
      return;
    }
    this.saving.set(true);
    this.formErrorKey.set(null);
    this.api
      .create({
        name,
        shape: pan.shape,
        widthCm: pan.widthCm,
        lengthCm: pan.lengthCm,
        heightCm: pan.heightCm,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.draft.set(emptyDraft());
          this.saving.set(false);
          this.added.emit(created);
        },
        error: (error: unknown) => {
          this.formErrorKey.set(
            apiErrorCode(error) === 'DUPLICATE'
              ? 'ADMIN.PAN_SIZES.DUPLICATE'
              : adminErrorKey(error, 'ADMIN.PAN_SIZES.SAVE_ERROR'),
          );
          this.saving.set(false);
        },
      });
  }

  protected remove(pan: PanSize): void {
    const question = this.translate.instant('ADMIN.PAN_SIZES.DELETE_CONFIRM', {
      name: pan.name[this.locale()],
    });
    if (this.busyId() || !confirm(question)) {
      return;
    }
    this.busyId.set(pan.id);
    this.listErrorKey.set(null);
    this.api
      .remove(pan.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.removed.emit(pan);
        },
        error: (error: unknown) => {
          this.listErrorKey.set(adminErrorKey(error, 'ADMIN.PAN_SIZES.DELETE_ERROR'));
          this.busyId.set(null);
        },
      });
  }
}
