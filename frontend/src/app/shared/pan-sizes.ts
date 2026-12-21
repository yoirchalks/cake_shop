export type PanShape = 'round' | 'ring' | 'rect';

export interface PanSize {
  id: string;
  shape: PanShape;
  // Top-view outer dimensions and depth, in centimetres.
  widthCm: number;
  lengthCm: number;
  heightCm: number;
}

// Typical disposable aluminium pans sold in Israeli supermarkets; sizes are approximate.
export const PAN_SIZES: readonly PanSize[] = [
  { id: 'english-cake', shape: 'rect', widthCm: 11, lengthCm: 25, heightCm: 7 },
  { id: 'small-english-cake', shape: 'rect', widthCm: 9, lengthCm: 20, heightCm: 6 },
  { id: 'round-20', shape: 'round', widthCm: 20, lengthCm: 20, heightCm: 6 },
  { id: 'round-22', shape: 'round', widthCm: 22, lengthCm: 22, heightCm: 6 },
  { id: 'round-24', shape: 'round', widthCm: 24, lengthCm: 24, heightCm: 6 },
  { id: 'round-26', shape: 'round', widthCm: 26, lengthCm: 26, heightCm: 6 },
  { id: 'round-30', shape: 'round', widthCm: 30, lengthCm: 30, heightCm: 6 },
  { id: 'kugelhopf', shape: 'ring', widthCm: 24, lengthCm: 24, heightCm: 9 },
  { id: 'square-22', shape: 'rect', widthCm: 22, lengthCm: 22, heightCm: 5 },
  { id: 'rect-medium', shape: 'rect', widthCm: 22, lengthCm: 30, heightCm: 5 },
  { id: 'rect-large', shape: 'rect', widthCm: 25, lengthCm: 35, heightCm: 6 },
];

// Stored as the product's fixed size: language-neutral, so it reads the same on any page.
export function panSizeLabel(pan: PanSize): string {
  return pan.shape === 'rect'
    ? `${pan.lengthCm}×${pan.widthCm}×${pan.heightCm} cm`
    : `Ø${pan.widthCm}×${pan.heightCm} cm`;
}

export function findPanSize(fixedSize: string): PanSize | undefined {
  return PAN_SIZES.find((pan) => panSizeLabel(pan) === fixedSize);
}
