import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  panSize: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  cakeProduct: { count: vi.fn() },
}));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));

const { create, panSizeLabel, remove } = await import('./panSizes.service.js');
const { panSizeInputSchema } = await import('../vals/catalog.js');

const names = { nameEn: 'Loaf', nameHe: 'אינגליש' };

describe('pan size labels', () => {
  it('labels rectangular pans by length, width and height', () => {
    expect(panSizeLabel({ shape: 'rect', widthCm: 11, lengthCm: 25, heightCm: 7 })).toBe('25×11×7 cm');
  });

  it('labels round and ring pans by diameter and height', () => {
    expect(panSizeLabel({ shape: 'ring', widthCm: 24, lengthCm: 24, heightCm: 9 })).toBe('Ø24×9 cm');
  });
});

describe('pan size input', () => {
  it('uses the diameter as the length of a round pan', () => {
    const pan = panSizeInputSchema.parse({ ...names, shape: 'round', widthCm: 20, lengthCm: 35, heightCm: 6 });
    expect(pan.lengthCm).toBe(20);
  });

  it('requires a length for a rectangular pan', () => {
    expect(panSizeInputSchema.safeParse({ ...names, shape: 'rect', widthCm: 20, heightCm: 6 }).success).toBe(false);
  });
});

describe('pan size management', () => {
  beforeEach(() => vi.clearAllMocks());

  it('stores the computed label', async () => {
    prismaMock.panSize.create.mockImplementation(({ data }) => ({ id: 'p1', createdAt: new Date(), ...data }));
    const pan = await create({ ...names, shape: 'rect', widthCm: 11, lengthCm: 25, heightCm: 7 });
    expect(pan.label).toBe('25×11×7 cm');
    expect(pan.name).toEqual({ en: 'Loaf', he: 'אינגליש' });
  });

  it('deletes a pan no product uses', async () => {
    prismaMock.panSize.findUnique.mockResolvedValue({ id: 'p1', label: 'Ø20×6 cm' });
    prismaMock.cakeProduct.count.mockResolvedValue(0);
    await remove('p1');
    expect(prismaMock.cakeProduct.count).toHaveBeenCalledWith({ where: { fixedSize: 'Ø20×6 cm' } });
    expect(prismaMock.panSize.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
  });

  it('refuses to delete a pan a product uses', async () => {
    prismaMock.panSize.findUnique.mockResolvedValue({ id: 'p1', label: 'Ø20×6 cm' });
    prismaMock.cakeProduct.count.mockResolvedValue(2);
    await expect(remove('p1')).rejects.toMatchObject({ code: 'PAN_SIZE_IN_USE' });
    expect(prismaMock.panSize.delete).not.toHaveBeenCalled();
  });

  it('rejects an unknown pan', async () => {
    prismaMock.panSize.findUnique.mockResolvedValue(null);
    await expect(remove('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
