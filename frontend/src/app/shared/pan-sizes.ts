import { BilingualText } from './models/order';

export type PanShape = 'round' | 'ring' | 'rect';

export const PAN_SHAPES: readonly PanShape[] = ['round', 'ring', 'rect'];

export interface PanSize {
  id: string;
  name: BilingualText;
  shape: PanShape;
  // Top-view outer dimensions and depth, in centimetres.
  widthCm: number;
  lengthCm: number;
  heightCm: number;
  // Stored as the product's fixed size: language-neutral, so it reads the same on any page.
  label: string;
}

export function findPanSize(pans: readonly PanSize[], fixedSize: string): PanSize | undefined {
  return pans.find((pan) => pan.label === fixedSize);
}
