import { Allergen } from '@prisma/client';

export const ALLERGEN_ORDER = Object.values(Allergen);

// Lowercased keywords (English and Hebrew) suggesting an ingredient contains an allergen.
// Only a starting point for new ingredients; admins confirm or change the tags.
const KEYWORDS: Record<Allergen, string[]> = {
  gluten: ['flour', 'wheat', 'barley', 'rye', 'spelt', 'semolina', 'breadcrumb', 'biscuit', 'cookie', 'קמח', 'חיטה', 'שעורה', 'שיפון', 'כוסמין', 'סולת', 'ביסקוויט', 'עוגיות'],
  eggs: ['egg', 'meringue', 'ביצ', 'מרנג'],
  milk: ['milk', 'butter', 'cream', 'cheese', 'yogurt', 'yoghurt', 'whey', 'lactose', 'mascarpone', 'ricotta', 'חלב', 'חמאה', 'שמנת', 'גבינ', 'יוגורט', 'מסקרפונה', 'ריקוטה'],
  peanuts: ['peanut', 'בוטנ'],
  tree_nuts: ['almond', 'hazelnut', 'walnut', 'pecan', 'cashew', 'pistachio', 'macadamia', 'praline', 'marzipan', 'nutella', 'שקד', 'אגוז', 'פקאן', 'קשיו', 'פיסטוק', 'מקדמיה', 'פרלין', 'מרציפן'],
  soy: ['soy', 'soya', 'lecithin', 'סויה', 'לציטין'],
  sesame: ['sesame', 'tahini', 'halva', 'halwa', 'שומשום', 'טחינה', 'חלבה'],
  fish: ['fish', 'anchov', 'דג', 'אנשובי'],
  crustaceans: ['shrimp', 'prawn', 'crab', 'lobster', 'שרימפס', 'סרטן', 'לובסטר'],
  molluscs: ['mussel', 'oyster', 'squid', 'clam', 'מולים', 'צדפ', 'קלמרי'],
  mustard: ['mustard', 'חרדל'],
  celery: ['celery', 'סלרי'],
  lupin: ['lupin', 'לופין', 'תורמוס'],
  sulphites: ['sulphite', 'sulfite', 'wine', 'יין', 'סולפיט'],
};

// Phrases that contain a keyword but not the allergen, removed before matching (longest first).
const EXCEPTIONS: Partial<Record<Allergen, string[]>> = {
  milk: ['coconut milk', 'almond milk', 'oat milk', 'soy milk', 'cocoa butter', 'peanut butter', 'חלב קוקוס', 'חלב שקדים', 'חלב סויה', 'חלב שיבולת', 'חמאת קקאו', 'חמאת בוטנים'],
  tree_nuts: ['coconut', 'nutmeg', 'אגוז מוסקט', 'קוקוס'],
  gluten: ['gluten-free flour', 'gluten free flour', 'קמח ללא גלוטן', 'gluten-free', 'gluten free', 'ללא גלוטן'],
};

export function suggestAllergens(...names: string[]): Allergen[] {
  const text = names.join(' ').toLocaleLowerCase();
  return ALLERGEN_ORDER.filter((allergen) => {
    let remaining = text;
    for (const exception of EXCEPTIONS[allergen] ?? []) {
      remaining = remaining.replaceAll(exception, ' ');
    }
    return KEYWORDS[allergen].some((keyword) => remaining.includes(keyword));
  });
}

export function deduceAllergens(ingredientAllergens: Allergen[][]): Allergen[] {
  const present = new Set(ingredientAllergens.flat());
  return ALLERGEN_ORDER.filter((allergen) => present.has(allergen));
}

export function effectiveAllergens(
  product: { allergenOverride: boolean; overrideAllergens: Allergen[] },
  deduced: Allergen[],
): Allergen[] {
  return product.allergenOverride ? ALLERGEN_ORDER.filter((allergen) => product.overrideAllergens.includes(allergen)) : deduced;
}
