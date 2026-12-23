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
import { TranslatePipe } from '@ngx-translate/core';
import { apiErrorCode } from '../../../shared/api-error';
import { AdminProductsService, LabelKind, ProductLabel } from '../admin-products.service';

@Component({
  selector: 'app-label-form',
  imports: [TranslatePipe],
  templateUrl: './label-form.html',
  styleUrls: ['../../admin-panel.css', './label-form.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabelForm {
  private readonly api = inject(AdminProductsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly kind = input.required<LabelKind>();
  readonly added = output<ProductLabel>();

  protected readonly keys = computed(() =>
    this.kind() === 'category'
      ? { title: 'ADMIN.LABELS.ADD_CATEGORY', duplicate: 'ADMIN.LABELS.DUPLICATE_CATEGORY' }
      : { title: 'ADMIN.LABELS.ADD_TAG', duplicate: 'ADMIN.LABELS.DUPLICATE_TAG' },
  );
  protected readonly nameEn = signal('');
  protected readonly nameHe = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal<'missing' | 'duplicate' | 'failed' | null>(null);

  protected setName(field: 'en' | 'he', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    (field === 'en' ? this.nameEn : this.nameHe).set(value);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const name = { en: this.nameEn().trim(), he: this.nameHe().trim() };
    if (this.saving()) {
      return;
    }
    if (!name.en || !name.he) {
      this.error.set('missing');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.api
      .createLabel(this.kind(), name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (label) => {
          this.nameEn.set('');
          this.nameHe.set('');
          this.saving.set(false);
          this.added.emit(label);
        },
        error: (error: unknown) => {
          this.error.set(apiErrorCode(error) === 'DUPLICATE' ? 'duplicate' : 'failed');
          this.saving.set(false);
        },
      });
  }
}
