import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, combineLatest, finalize, map, of, switchMap, tap } from 'rxjs';
import { FridayInfo } from '../../../shared/components/friday-info/friday-info';
import { injectLocale } from '../../../shared/locale';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import { AdminOrdersService, ProductionSummary } from '../admin-orders.service';

const QUANTITY_DECIMALS = 2;

@Component({
  selector: 'app-production-list',
  imports: [TranslatePipe, BilingualPipe, FridayInfo],
  templateUrl: './production-list.html',
  styleUrls: ['../../admin-panel.css', './production-list.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductionList {
  private readonly ordersService = inject(AdminOrdersService);
  private readonly destroyRef = inject(DestroyRef);

  readonly friday = input.required<string>();
  // Bumped by the parent whenever an order changes, so totals are recalculated.
  readonly revision = input(0);

  protected readonly locale = injectLocale();
  protected readonly list = signal<ProductionSummary | null>(null);
  protected readonly failed = signal(false);
  protected readonly exporting = signal(false);
  protected readonly exportFailed = signal(false);

  constructor() {
    combineLatest([toObservable(this.friday), toObservable(this.revision)])
      .pipe(
        tap(() => this.failed.set(false)),
        switchMap(([friday]) =>
          this.ordersService.production(friday).pipe(
            catchError(() => {
              this.failed.set(true);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((list) => this.list.set(list));
  }

  protected unitKey(unit: string): string {
    return `ADMIN.RECIPES.UNITS.${unit}`;
  }

  protected formatQuantity(quantity: number): number {
    return Number(quantity.toFixed(QUANTITY_DECIMALS));
  }

  protected print(): void {
    window.print();
  }

  protected exportCsv(): void {
    const friday = this.friday();
    this.exporting.set(true);
    this.exportFailed.set(false);
    this.ordersService
      .productionCsv(friday)
      .pipe(
        map((blob) => URL.createObjectURL(blob)),
        finalize(() => this.exporting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (url) => {
          const link = document.createElement('a');
          link.href = url;
          link.download = `ingredients-${friday}.csv`;
          link.click();
          URL.revokeObjectURL(url);
        },
        error: () => this.exportFailed.set(true),
      });
  }
}
