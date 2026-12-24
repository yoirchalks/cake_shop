import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { adminErrorKey } from '../../../shared/api-error';
import { AccountingService, EntryKind } from '../accounting.service';

@Component({
  selector: 'app-manual-entry',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './manual-entry.html',
  styleUrls: ['../../admin-panel.css', './manual-entry.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManualEntry {
  private readonly accounting = inject(AccountingService);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly saved = output<void>();

  protected readonly saving = signal(false);
  protected readonly incomplete = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  private readonly savedKind = signal<EntryKind | null>(null);
  protected readonly savedMessageKey = computed(() => {
    const kind = this.savedKind();
    if (!kind) return null;
    return kind === 'income'
      ? 'ADMIN.ACCOUNTING.MANUAL.SAVED_INCOME'
      : 'ADMIN.ACCOUNTING.MANUAL.SAVED_EXPENSE';
  });

  protected readonly form = this.formBuilder.group({
    kind: this.formBuilder.control<EntryKind>('expense'),
    description: ['', Validators.required],
    amountNis: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    date: [todayInJerusalem(), Validators.required],
  });

  protected save(): void {
    this.savedKind.set(null);
    this.incomplete.set(this.form.invalid);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.errorKey.set(null);
    this.saving.set(true);
    this.accounting
      .addEntry({
        kind: value.kind,
        description: value.description.trim(),
        amountNis: Math.round((value.amountNis ?? 0) * 100) / 100,
        date: value.date,
      })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.savedKind.set(value.kind);
          this.form.reset({ kind: value.kind, date: value.date });
          this.saved.emit();
        },
        error: (error: unknown) =>
          this.errorKey.set(adminErrorKey(error, 'ADMIN.ACCOUNTING.MANUAL.SAVE_FAILED')),
      });
  }
}

function todayInJerusalem(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
}
