import { Product } from '../shared/models/order';

export const SHOP_VIEWS = ['discover', 'all', 'quick'] as const;
export type ShopView = (typeof SHOP_VIEWS)[number];

export function parseShopView(value: string | null): ShopView {
  return SHOP_VIEWS.find((view) => view === value) ?? 'discover';
}

// A cake whose details are open; a frozen one is sold at the freezer price.
export interface CakeSelection {
  product: Product;
  fromFreezer: boolean;
}
