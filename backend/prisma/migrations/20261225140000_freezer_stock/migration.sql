-- AlterTable
ALTER TABLE "CakeProduct" DROP COLUMN "inFreezer",
ADD COLUMN     "freezerStock" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "CakeProduct" ADD CONSTRAINT "CakeProduct_freezerStock_nonnegative" CHECK ("freezerStock" >= 0);

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "fromFreezer" BOOLEAN NOT NULL DEFAULT false;
