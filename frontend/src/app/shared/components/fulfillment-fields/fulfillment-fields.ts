import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../locale';
import { DeliveryStreet, FulfillmentInfo } from '../../models/order';
import { BilingualPipe } from '../../pipes/bilingual';
import { APARTMENT_MAX, FulfillmentForm, HOUSE_NUMBER_MAX, NOTES_MAX } from './fulfillment-form';

@Component({
  selector: 'app-fulfillment-fields',
  imports: [ReactiveFormsModule, TranslatePipe, BilingualPipe],
  templateUrl: './fulfillment-fields.html',
  styleUrl: './fulfillment-fields.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FulfillmentFields {
  readonly group = input.required<FulfillmentForm>();
  readonly info = input.required<FulfillmentInfo>();
  readonly streets = input.required<DeliveryStreet[]>();
  // Shown only after a submit attempt, so a fresh form isn't covered in errors.
  readonly showErrors = input(false);
  readonly idPrefix = input('fulfillment');

  protected readonly locale = injectLocale();
  protected readonly houseNumberMax = HOUSE_NUMBER_MAX;
  protected readonly apartmentMax = APARTMENT_MAX;
  protected readonly notesMax = NOTES_MAX;
  protected readonly pickupAvailable = computed(() => this.info().pickup.available);

  protected isDelivery(): boolean {
    return this.group().controls.method.value === 'delivery';
  }

  protected hasError(error: 'streetRequired' | 'houseNumberRequired'): boolean {
    return this.showErrors() && this.group().hasError(error);
  }
}
