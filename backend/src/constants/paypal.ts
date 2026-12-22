export const PAYPAL_CURRENCY = 'ILS';

// PayPal takes major units as a decimal string.
export function toPaypalAmount(totalNis: number): string {
  return totalNis.toFixed(2);
}
