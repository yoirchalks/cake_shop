-- CreateEnum
CREATE TYPE "Allergen" AS ENUM ('gluten', 'eggs', 'milk', 'peanuts', 'tree_nuts', 'soy', 'sesame', 'fish', 'crustaceans', 'molluscs', 'mustard', 'celery', 'lupin', 'sulphites');

-- AlterTable: allergens are now deduced from the recipe; ingredient text comes from the recipe.
ALTER TABLE "CakeProduct" ADD COLUMN     "allergenNoteEn" TEXT,
ADD COLUMN     "allergenNoteHe" TEXT,
ADD COLUMN     "allergenOverride" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "overrideAllergens" "Allergen"[] DEFAULT ARRAY[]::"Allergen"[];

-- Keep previously typed allergen text as the product's allergen note.
UPDATE "CakeProduct" SET "allergenNoteEn" = "allergenEn", "allergenNoteHe" = "allergenHe";

ALTER TABLE "CakeProduct" DROP COLUMN "allergenEn",
DROP COLUMN "allergenHe",
DROP COLUMN "ingredientEn",
DROP COLUMN "ingredientHe";

-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "allergens" "Allergen"[] DEFAULT ARRAY[]::"Allergen"[];
