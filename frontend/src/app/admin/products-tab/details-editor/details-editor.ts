import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../../shared/locale';
import { findPanSize, PanSize } from '../../../shared/pan-sizes';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import { ProductDetails } from '../product-details';

type TextField = Exclude<keyof ProductDetails, 'priceNis'>;

@Component({
  selector: 'app-details-editor',
  imports: [TranslatePipe, BilingualPipe],
  templateUrl: './details-editor.html',
  styleUrls: ['../../admin-panel.css', './details-editor.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailsEditor {
  readonly details = model.required<ProductDetails>();
  readonly pans = input.required<readonly PanSize[]>();

  protected readonly locale = injectLocale();
  // A size matching no listed pan stays selectable until it is changed.
  protected readonly legacySize = computed(() => {
    const size = this.details().fixedSize;
    return findPanSize(this.pans(), size) ? null : size;
  });

  protected setText(field: TextField, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)
      .value;
    this.details.update((details) => ({ ...details, [field]: value }));
  }

  protected setPrice(event: Event): void {
    const input = event.target as HTMLInputElement;
    const priceNis = input.value === '' ? null : input.valueAsNumber;
    this.details.update((details) => ({ ...details, priceNis }));
  }
}
