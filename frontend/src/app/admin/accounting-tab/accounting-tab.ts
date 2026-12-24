import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { orderErrorKey } from '../../shared/api-error';
import { injectLocale } from '../../shared/locale';
import { shortOrderId } from '../../shared/models/order';
import { LocalDatePipe } from '../../shared/pipes/local-date';
import { AdminOrdersService } from '../orders-tab/admin-orders.service';
import { AccountingService, AccountingSummary, CashDueOrder } from './accounting.service';
import { ManualEntry } from './manual-entry/manual-entry';
import { ReceiptScanner } from './receipt-scanner/receipt-scanner';
import { TransactionList } from './transaction-list/transaction-list';

@Component({
  selector: 'app-accounting-tab',
  imports: [TranslatePipe, DecimalPipe, LocalDatePipe, ReceiptScanner, ManualEntry, TransactionList],
  templateUrl: './accounting-tab.html',
  styleUrls: ['../admin-panel.css', './accounting-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountingTab {
  private readonly accounting = inject(AccountingService);
  private readonly ordersService = inject(AdminOrdersService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly locale = injectLocale();
  protected readonly summary = signal<AccountingSummary | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly busyOrderId = signal<string | null>(null);
  protected readonly cashErrorKey = signal<string | null>(null);
  protected readonly shortOrderId = shortOrderId;

  constructor() {
    this.loadSummary();
  }

  protected loadSummary(): void {
    this.accounting
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.loadFailed.set(false);
        },
        error: () => this.loadFailed.set(true),
      });
  }

  protected markCashPaid(order: CashDueOrder): void {
    this.busyOrderId.set(order.id);
    this.cashErrorKey.set(null);
    this.ordersService
      .markCashPaid(order.id)
      .pipe(
        finalize(() => this.busyOrderId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.loadSummary(),
        error: (error: unknown) => {
          this.cashErrorKey.set(orderErrorKey(error));
          this.loadSummary();
        },
      });
  }
}
