export interface CommonIngredient {
  nameEn: string;
  nameHe: string;
  gramsPerCup: number | null;
}

// King Arthur Baking ingredient weight chart, rescaled from a 236.6 ml US cup to the shop's 240 ml cup.
export const COMMON_INGREDIENTS: readonly CommonIngredient[] = [
  { nameEn: 'All-purpose flour', nameHe: 'קמח לבן', gramsPerCup: 122 },
  { nameEn: 'Bread flour', nameHe: 'קמח לחם', gramsPerCup: 122 },
  { nameEn: 'Cake flour', nameHe: 'קמח לעוגות', gramsPerCup: 122 },
  { nameEn: 'Whole wheat flour', nameHe: 'קמח מלא', gramsPerCup: 115 },
  { nameEn: 'Almond flour', nameHe: 'קמח שקדים', gramsPerCup: 97 },
  { nameEn: 'Cornstarch', nameHe: 'קורנפלור', gramsPerCup: 114 },
  { nameEn: 'Sugar', nameHe: 'סוכר', gramsPerCup: 201 },
  { nameEn: 'Brown sugar', nameHe: 'סוכר חום', gramsPerCup: 216 },
  { nameEn: 'Powdered sugar', nameHe: 'אבקת סוכר', gramsPerCup: 115 },
  { nameEn: 'Cocoa powder', nameHe: 'אבקת קקאו', gramsPerCup: 85 },
  { nameEn: 'Butter', nameHe: 'חמאה', gramsPerCup: 229 },
  { nameEn: 'Vegetable oil', nameHe: 'שמן צמחי', gramsPerCup: 201 },
  { nameEn: 'Milk', nameHe: 'חלב', gramsPerCup: 230 },
  { nameEn: 'Water', nameHe: 'מים', gramsPerCup: 230 },
  { nameEn: 'Heavy cream', nameHe: 'שמנת מתוקה', gramsPerCup: 230 },
  { nameEn: 'Sour cream', nameHe: 'שמנת חמוצה', gramsPerCup: 230 },
  { nameEn: 'Yogurt', nameHe: 'יוגורט', gramsPerCup: 230 },
  { nameEn: 'Cream cheese', nameHe: 'גבינת שמנת', gramsPerCup: 230 },
  { nameEn: 'Honey', nameHe: 'דבש', gramsPerCup: 341 },
  { nameEn: 'Maple syrup', nameHe: 'סירופ מייפל', gramsPerCup: 316 },
  { nameEn: 'Rolled oats', nameHe: 'שיבולת שועל', gramsPerCup: 90 },
  { nameEn: 'Chocolate chips', nameHe: 'שבבי שוקולד', gramsPerCup: 172 },
  { nameEn: 'Shredded coconut', nameHe: 'קוקוס טחון', gramsPerCup: 86 },
  { nameEn: 'Chopped walnuts', nameHe: 'אגוזי מלך קצוצים', gramsPerCup: 115 },
  { nameEn: 'Raisins', nameHe: 'צימוקים', gramsPerCup: 151 },
  { nameEn: 'Salt', nameHe: 'מלח', gramsPerCup: 292 },
  { nameEn: 'Baking powder', nameHe: 'אבקת אפייה', gramsPerCup: 195 },
  { nameEn: 'Baking soda', nameHe: 'סודה לשתייה', gramsPerCup: 292 },
  { nameEn: 'Vanilla extract', nameHe: 'תמצית וניל', gramsPerCup: 227 },
  { nameEn: 'Instant yeast', nameHe: 'שמרים יבשים', gramsPerCup: 146 },
];

export function findCommonIngredient(nameEn: string): CommonIngredient | undefined {
  const name = nameEn.trim().toLocaleLowerCase();
  return COMMON_INGREDIENTS.find((ingredient) => ingredient.nameEn.toLocaleLowerCase() === name);
}
