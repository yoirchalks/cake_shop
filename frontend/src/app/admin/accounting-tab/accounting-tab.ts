import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { AccountingService, AccountingSummary } from './accounting.service';
import { ReceiptScanner } from './receipt-scanner/receipt-scanner';

@Component({
  selector: 'app-accounting-tab',
  imports: [TranslatePipe, DecimalPipe, ReceiptScanner],
  templateUrl: './accounting-tab.html',
  styleUrls: ['../admin-panel.css', './accounting-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountingTab {
  private readonly accounting = inject(AccountingService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly summary = signal<AccountingSummary | null>(null);
  protected readonly loadFailed = signal(false);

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
}
