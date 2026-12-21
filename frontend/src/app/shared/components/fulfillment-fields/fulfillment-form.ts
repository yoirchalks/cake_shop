import {
  AbstractControl,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { FulfillmentInput, FulfillmentMethod } from '../../models/order';

// Must match the API's limits in vals/order.ts.
export const HOUSE_NUMBER_MAX = 10;
export const APARTMENT_MAX = 20;
export const NOTES_MAX = 500;

export type FulfillmentForm = FormGroup<{
  method: FormControl<FulfillmentMethod>;
  streetId: FormControl<string>;
  houseNumber: FormControl<string>;
  apartment: FormControl<string>;
  notes: FormControl<string>;
}>;

function deliveryAddressRequired(group: AbstractControl): ValidationErrors | null {
  const { method, streetId, houseNumber } = (group as FulfillmentForm).getRawValue();
  if (method !== 'delivery') return null;
  const errors: ValidationErrors = {};
  if (!streetId) errors['streetRequired'] = true;
  if (!houseNumber.trim()) errors['houseNumberRequired'] = true;
  return Object.keys(errors).length ? errors : null;
}

export function createFulfillmentForm(
  formBuilder: NonNullableFormBuilder,
  method: FulfillmentMethod = 'delivery',
): FulfillmentForm {
  return formBuilder.group(
    {
      method: formBuilder.control<FulfillmentMethod>(method),
      streetId: [''],
      houseNumber: ['', Validators.maxLength(HOUSE_NUMBER_MAX)],
      apartment: ['', Validators.maxLength(APARTMENT_MAX)],
      notes: ['', Validators.maxLength(NOTES_MAX)],
    },
    { validators: deliveryAddressRequired },
  );
}

export function toFulfillmentInput(form: FulfillmentForm): FulfillmentInput {
  const value = form.getRawValue();
  if (value.method === 'pickup') return { method: 'pickup' };
  return {
    method: 'delivery',
    streetId: value.streetId,
    houseNumber: value.houseNumber.trim(),
    apartment: value.apartment.trim() || undefined,
    notes: value.notes.trim() || undefined,
  };
}
