import { readImageWithOllama } from '../lib/ollama.js';
import {
  parseScannedRecipe,
  scannedRecipeJsonSchema,
  type ScannedRecipe,
} from './recipeScanSchema.js';

const prompt = `You read photographed, scanned, or handwritten cake recipes written in Hebrew or English.
List only the ingredients that are printed in the image, not the method steps. Never add ingredients that are not printed. Reply with JSON only.
Read each ingredient line on its own; every field of an item must describe that same line.
For each ingredient:
- nameHe: the ingredient name in Hebrew. If the line is in Hebrew, copy it exactly; otherwise translate it.
- nameEn: the English translation of that same ingredient, short and generic.
  Never use any script other than Hebrew and Latin.
- quantity: a number. Mixed numbers add up: 1½ or 1 1/2 is 1.5, 2¼ is 2.25, ½ is 0.5. null if no amount is given.
- unit: one of g, kg, oz, lb, ml, l, tsp, tbsp, cup, fl_oz, piece. null if unknown.
  Hebrew units: גרם=g, ק"ג=kg, מ"ל=ml, ליטר=l, כוס or כוסות=cup, כפית or כפיות=tsp (teaspoon),
  כף or כפות=tbsp (tablespoon; כף without ית is a tablespoon), a plain count such as 3 ביצים=piece.
If a recipe lists the same ingredient in several parts (for example dough and frosting), list it once per part as printed.`;

export function readRecipe(imageBase64: string): Promise<ScannedRecipe> {
  return readImageWithOllama(prompt, imageBase64, scannedRecipeJsonSchema, parseScannedRecipe);
}
