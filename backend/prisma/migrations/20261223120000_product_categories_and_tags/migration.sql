-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameHe" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_nameEn_key" ON "ProductCategory"("nameEn");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_nameHe_key" ON "ProductCategory"("nameHe");

-- Seed the starting categories; "other" is the default for products.
INSERT INTO "ProductCategory" ("id", "nameEn", "nameHe") VALUES
    ('other', 'Other', 'אחר'),
    ('desserts', 'Desserts', 'קינוחים'),
    ('cheesecakes', 'Cheesecakes', 'עוגות גבינה');

-- AlterTable
ALTER TABLE "CakeProduct" ADD COLUMN     "categoryId" TEXT NOT NULL DEFAULT 'other';

-- CreateIndex
CREATE INDEX "CakeProduct_categoryId_idx" ON "CakeProduct"("categoryId");

-- AddForeignKey
ALTER TABLE "CakeProduct" ADD CONSTRAINT "CakeProduct_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "ProductTag" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameHe" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductTag_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductTag_nameEn_key" ON "ProductTag"("nameEn");

-- CreateIndex
CREATE UNIQUE INDEX "ProductTag_nameHe_key" ON "ProductTag"("nameHe");

-- CreateTable
CREATE TABLE "_CakeProductToProductTag" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CakeProductToProductTag_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_CakeProductToProductTag_B_index" ON "_CakeProductToProductTag"("B");

-- AddForeignKey
ALTER TABLE "_CakeProductToProductTag" ADD CONSTRAINT "_CakeProductToProductTag_A_fkey" FOREIGN KEY ("A") REFERENCES "CakeProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CakeProductToProductTag" ADD CONSTRAINT "_CakeProductToProductTag_B_fkey" FOREIGN KEY ("B") REFERENCES "ProductTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
