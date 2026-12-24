import { DecimalPipe } from '@angular/common';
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
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { finalize, Observable } from 'rxjs';
import { adminErrorKey } from '../../../shared/api-error';
import { AccountingService, TransactionSummary } from '../accounting.service';

@Component({
  selector: 'app-transaction-list',
  imports: [ReactiveFormsModule, TranslatePipe, DecimalPipe],
  templateUrl: './transaction-list.html',
  styleUrls: ['../../admin-panel.css', './transaction-list.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionList {
  private readonly accounting = inject(AccountingService);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly transactions = input.required<TransactionSummary[]>();
  readonly changed = output<void>();

  protected readonly editingId = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);
  protected readonly errorKey = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    description: ['', Validators.required],
    amountNis: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    date: ['', Validators.required],
  });

  protected edit(transaction: TransactionSummary): void {
    this.errorKey.set(null);
    this.form.reset({
      description: transaction.description,
      amountNis: transaction.amountNis,
      date: transaction.date,
    });
    this.editingId.set(transaction.id);
  }

  protected cancel(): void {
    this.editingId.set(null);
    this.errorKey.set(null);
  }

  protected save(transaction: TransactionSummary): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorKey.set('ADMIN.ACCOUNTING.MANUAL.INCOMPLETE');
      return;
    }
    const value = this.form.getRawValue();
    this.run(
      transaction,
      this.accounting.updateEntry(transaction.kind, transaction.id, {
        description: value.description.trim(),
        amountNis: Math.round((value.amountNis ?? 0) * 100) / 100,
        date: value.date,
      }),
      'ADMIN.ACCOUNTING.EDIT_FAILED',
    );
  }

  protected remove(transaction: TransactionSummary): void {
    if (
      !confirm(
        this.translate.instant('ADMIN.ACCOUNTING.DELETE_CONFIRM', {
          description: transaction.description,
        }),
      )
    ) {
      return;
    }
    this.run(
      transaction,
      this.accounting.deleteEntry(transaction.kind, transaction.id),
      'ADMIN.ACCOUNTING.DELETE_FAILED',
    );
  }

  private run(
    transaction: TransactionSummary,
    request: Observable<unknown>,
    failureKey: string,
  ): void {
    this.busyId.set(transaction.id);
    this.errorKey.set(null);
    request
      .pipe(
        finalize(() => this.busyId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.editingId.set(null);
          this.changed.emit();
        },
        error: (error: unknown) => this.errorKey.set(adminErrorKey(error, failureKey)),
      });
  }
}
