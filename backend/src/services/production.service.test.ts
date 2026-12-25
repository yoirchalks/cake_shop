import { describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({ order: { findMany: vi.fn() }, recipeIngredient: { findMany: vi.fn() } }));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));

const { getProductionList, toCsv } = await import('./production.service.js');

describe('production list query', () => {
  it('counts only approved, non-cancelled, paid orders for the Friday', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      { items: [{ productId: 'p1', nameEn: 'Choc', nameHe: 'שוקו', quantity: 2 }] },
    ]);
    prismaMock.recipeIngredient.findMany.mockResolvedValue([
      { productId: 'p1', ingredientId: 'i1', quantity: '1.5', unit: 'cup', ingredient: { nameEn: 'Flour, white', nameHe: 'קמח', gramsPerCup: '120' } },
    ]);

    const list = await getProductionList('2026-12-25');

    expect(prismaMock.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          selectedFriday: new Date('2026-12-25T00:00:00.000Z'),
          status: { in: ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'] },
          OR: [{ paymentStatus: 'approved' }, { paymentMethod: 'cash', paymentStatus: 'awaiting_payment' }],
        },
        // Freezer cakes are already baked.
        select: { items: expect.objectContaining({ where: { fromFreezer: false } }) },
      }),
    );
    expect(list.ingredients).toEqual([{ ingredientId: 'i1', name: { en: 'Flour, white', he: 'קמח' }, quantity: 360, unit: 'g' }]);
    expect(toCsv(list)).toBe('\uFEFFingredient_en,ingredient_he,quantity,unit\n"Flour, white",קמח,360,g\n');
  });
});
