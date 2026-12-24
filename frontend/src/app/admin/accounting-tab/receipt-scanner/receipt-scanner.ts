import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DecimalPipe } from '@angular/common';
import { scanErrorKey, toJpegBase64 } from '../../../shared/scan-image';
import { FileSelector } from '../../../shared/components/file-selector/file-selector';
import { AccountingService, ScannedReceipt } from '../accounting.service';

type ScanState = 'idle' | 'scanning' | 'review' | 'saving';

@Component({
  selector: 'app-receipt-scanner',
  imports: [ReactiveFormsModule, TranslatePipe, DecimalPipe, FileSelector],
  templateUrl: './receipt-scanner.html',
  styleUrls: ['../../admin-panel.css', './receipt-scanner.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiptScanner {
  private readonly accounting = inject(AccountingService);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly saved = output<void>();

  protected readonly state = signal<ScanState>('idle');
  protected readonly errorKey = signal<string | null>(null);
  protected readonly incomplete = signal(false);
  protected readonly savedCount = signal<number | null>(null);
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly scanned = signal<ScannedReceipt | null>(null);
  private readonly imageBase64 = signal<string | null>(null);
  protected readonly imageReady = computed(() => this.imageBase64() !== null);

  protected readonly form = this.formBuilder.group({
    vendor: [''],
    purchasedOn: ['', Validators.required],
    addTax: [false],
    items: this.formBuilder.array([this.createItem()]),
  });

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly selectedItems = computed(() =>
    (this.formValue().items ?? []).filter((item) => item.selected),
  );
  protected readonly taxRate = computed(() => this.scanned()?.taxRate ?? null);
  protected readonly taxAdded = computed(
    () => !!this.formValue().addTax && this.taxRate() !== null,
  );
  private readonly appliedTaxRate = computed(() => (this.taxAdded() ? (this.taxRate() ?? 0) : 0));
  protected readonly lineAmountsWithTax = computed(() =>
    (this.formValue().items ?? []).map((item) =>
      item.selected ? this.withTax(item.amountNis ?? 0) : null,
    ),
  );
  protected readonly selectedTotal = computed(() =>
    this.lineAmountsWithTax().reduce<number>((sum, amount) => sum + (amount ?? 0), 0),
  );
  protected readonly foreignCurrency = computed(() => {
    const currency = this.scanned()?.currency;
    return currency && currency !== 'ILS' ? currency : null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.revokePreview());
  }

  protected get items() {
    return this.form.controls.items;
  }

  protected async onFileSelected(file: File): Promise<void> {
    this.errorKey.set(null);
    this.savedCount.set(null);
    this.scanned.set(null);
    this.state.set('idle');
    this.revokePreview();
    this.previewUrl.set(URL.createObjectURL(file));
    try {
      this.imageBase64.set(await toJpegBase64(file));
    } catch {
      this.imageBase64.set(null);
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
    this.accounting
      .scanReceipt(image)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (receipt) => {
          this.scanned.set(receipt);
          this.fillForm(receipt);
          this.state.set('review');
        },
        error: (error: unknown) => {
          this.errorKey.set(scanErrorKey(error, 'ADMIN.ACCOUNTING.RECEIPT.SCAN_FAILED'));
          this.state.set('idle');
        },
      });
  }

  protected addItem(): void {
    this.items.push(this.createItem());
  }

  protected removeItem(index: number): void {
    this.items.removeAt(index);
  }

  protected save(): void {
    this.incomplete.set(this.form.invalid);
    if (this.form.invalid || this.selectedItems().length === 0) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const items = value.items
      .filter((item) => item.selected)
      .map((item) => ({
        description: item.description.trim(),
        quantity: item.quantity,
        amountNis: this.withTax(item.amountNis ?? 0),
      }));

    this.errorKey.set(null);
    this.state.set('saving');
    this.accounting
      .saveReceipt({
        vendor: value.vendor.trim() || null,
        purchasedOn: value.purchasedOn,
        totalNis: this.scanned()?.total ?? null,
        items,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savedCount.set(items.length);
          this.reset();
          this.saved.emit();
        },
        error: (error: unknown) => {
          this.errorKey.set(scanErrorKey(error, 'ADMIN.ACCOUNTING.RECEIPT.SAVE_FAILED'));
          this.state.set('review');
        },
      });
  }

  protected reset(): void {
    this.revokePreview();
    this.imageBase64.set(null);
    this.scanned.set(null);
    this.form.reset();
    this.items.clear();
    this.state.set('idle');
  }

  private fillForm(receipt: ScannedReceipt): void {
    this.items.clear();
    for (const item of receipt.items) {
      this.items.push(this.createItem(item.description, item.quantity, item.total));
    }
    if (receipt.items.length === 0) {
      this.items.push(this.createItem());
    }
    this.form.patchValue({
      vendor: receipt.vendor ?? '',
      purchasedOn: receipt.date ?? todayInJerusalem(),
      addTax: taxAddedOnTop(receipt),
    });
  }

  private withTax(amount: number): number {
    return Math.round(amount * (1 + this.appliedTaxRate() / 100) * 100) / 100;
  }

  private createItem(
    description = '',
    quantity: number | null = null,
    amountNis: number | null = null,
  ) {
    return this.formBuilder.group({
      selected: [true],
      description: [description, Validators.required],
      quantity: this.formBuilder.control<number | null>(quantity, Validators.min(0)),
      amountNis: this.formBuilder.control<number | null>(amountNis, Validators.required),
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

// Tax is charged on top of the line prices when the total exceeds the subtotal by at least the tax.
// Otherwise, for example with VAT already included in the prices, the lines are kept as printed.
function taxAddedOnTop({ subtotal, tax, taxRate, total }: ScannedReceipt): boolean {
  return (
    subtotal !== null &&
    tax !== null &&
    taxRate !== null &&
    total !== null &&
    total - subtotal >= tax - 0.01
  );
}

function todayInJerusalem(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
}
