-- CreateEnum
CREATE TYPE "PanShape" AS ENUM ('round', 'ring', 'rect');

-- CreateTable
CREATE TABLE "PanSize" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameHe" TEXT NOT NULL,
    "shape" "PanShape" NOT NULL,
    "widthCm" INTEGER NOT NULL,
    "lengthCm" INTEGER NOT NULL,
    "heightCm" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PanSize_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PanSize_nameEn_key" ON "PanSize"("nameEn");

-- CreateIndex
CREATE UNIQUE INDEX "PanSize_nameHe_key" ON "PanSize"("nameHe");

-- CreateIndex
CREATE UNIQUE INDEX "PanSize_label_key" ON "PanSize"("label");

-- Seed the pans that were previously built into the app, keeping their labels so existing products still match.
INSERT INTO "PanSize" ("id", "nameEn", "nameHe", "shape", "widthCm", "lengthCm", "heightCm", "label", "createdAt") VALUES
    ('english-cake', 'English cake pan', 'תבנית אינגליש קייק', 'rect', 11, 25, 7, '25×11×7 cm', CURRENT_TIMESTAMP + INTERVAL '1 ms'),
    ('small-english-cake', 'Small English cake pan', 'תבנית אינגליש קייק קטנה', 'rect', 9, 20, 6, '20×9×6 cm', CURRENT_TIMESTAMP + INTERVAL '2 ms'),
    ('round-20', 'Round 20 cm', 'עגולה 20 ס״מ', 'round', 20, 20, 6, 'Ø20×6 cm', CURRENT_TIMESTAMP + INTERVAL '3 ms'),
    ('round-22', 'Round 22 cm', 'עגולה 22 ס״מ', 'round', 22, 22, 6, 'Ø22×6 cm', CURRENT_TIMESTAMP + INTERVAL '4 ms'),
    ('round-24', 'Round 24 cm', 'עגולה 24 ס״מ', 'round', 24, 24, 6, 'Ø24×6 cm', CURRENT_TIMESTAMP + INTERVAL '5 ms'),
    ('round-26', 'Round 26 cm', 'עגולה 26 ס״מ', 'round', 26, 26, 6, 'Ø26×6 cm', CURRENT_TIMESTAMP + INTERVAL '6 ms'),
    ('round-30', 'Round 12" (30 cm)', 'עגולה 12 אינץ׳ (30 ס״מ)', 'round', 30, 30, 6, 'Ø30×6 cm', CURRENT_TIMESTAMP + INTERVAL '7 ms'),
    ('kugelhopf', 'Kugelhopf (bundt)', 'קוגלהוף', 'ring', 24, 24, 9, 'Ø24×9 cm', CURRENT_TIMESTAMP + INTERVAL '8 ms'),
    ('square-22', 'Square', 'מרובעת', 'rect', 22, 22, 5, '22×22×5 cm', CURRENT_TIMESTAMP + INTERVAL '9 ms'),
    ('rect-medium', 'Rectangular, medium', 'מלבנית בינונית', 'rect', 22, 30, 5, '30×22×5 cm', CURRENT_TIMESTAMP + INTERVAL '10 ms'),
    ('rect-large', 'Rectangular, large', 'מלבנית גדולה', 'rect', 25, 35, 6, '35×25×6 cm', CURRENT_TIMESTAMP + INTERVAL '11 ms');
