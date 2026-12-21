import { env } from '../config/env.js';
import type { BilingualText } from '../types/common.js';

export interface FulfillmentInfoDto {
  pickup: { available: boolean; address: BilingualText; hours: BilingualText };
  delivery: { area: BilingualText; feeNis: number };
}

export function isPickupConfigured(): boolean {
  return Boolean(env.PICKUP_ADDRESS_EN && env.PICKUP_ADDRESS_HE);
}

export function getFulfillmentInfo(): FulfillmentInfoDto {
  return {
    pickup: {
      available: isPickupConfigured(),
      address: { en: env.PICKUP_ADDRESS_EN, he: env.PICKUP_ADDRESS_HE },
      hours: { en: env.PICKUP_HOURS_EN, he: env.PICKUP_HOURS_HE },
    },
    delivery: { area: { en: 'Gilo', he: 'גילה' }, feeNis: env.DELIVERY_FEE_NIS },
  };
}
