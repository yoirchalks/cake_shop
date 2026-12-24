import { ChangeDetectionStrategy, Component, computed, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PAN_SIZES, panSizeLabel } from '../../../shared/pan-sizes';
import { ProductDetails } from '../product-details';

type TextField = Exclude<keyof ProductDetails, 'priceNis'>;

const PAN_OPTIONS = PAN_SIZES.map((pan) => ({ id: pan.id, value: panSizeLabel(pan) }));

@Component({
  selector: 'app-details-editor',
  imports: [TranslatePipe],
  templateUrl: './details-editor.html',
  styleUrls: ['../../admin-panel.css', './details-editor.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailsEditor {
  readonly details = model.required<ProductDetails>();

  protected readonly panOptions = PAN_OPTIONS;
  // A size saved before the pan list existed stays selectable until it is changed.
  protected readonly legacySize = computed(() => {
    const size = this.details().fixedSize;
    return PAN_OPTIONS.some((option) => option.value === size) ? null : size;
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
