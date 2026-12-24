-- AlterTable
ALTER TABLE "CakeProduct" ADD COLUMN     "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Keep each product's existing image as its cover.
UPDATE "CakeProduct" SET "imageUrls" = ARRAY["imageUrl"];

ALTER TABLE "CakeProduct" DROP COLUMN "imageUrl";
