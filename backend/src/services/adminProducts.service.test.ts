import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  cakeProduct: { findUnique: vi.fn(), delete: vi.fn(), update: vi.fn() },
  productCategory: { findUnique: vi.fn() },
  productTag: { count: vi.fn() },
}));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));
const unlinkMock = vi.hoisted(() => vi.fn());
vi.mock('node:fs/promises', () => ({ unlink: unlinkMock }));

const { remove, setImages, update } = await import('./adminProducts.service.js');
const { env } = await import('../config/env.js');

describe('admin product removal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    unlinkMock.mockResolvedValue(undefined);
  });

  it('deletes the product and its uploaded image', async () => {
    prismaMock.cakeProduct.findUnique.mockResolvedValue({ id: 'p1', imageUrls: ['/uploads/cake.png'] });
    await remove('p1');
    expect(prismaMock.cakeProduct.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
    expect(unlinkMock).toHaveBeenCalledWith(expect.stringMatching(/cake\.png$/));
  });

  it('rejects an unknown product', async () => {
    prismaMock.cakeProduct.findUnique.mockResolvedValue(null);
    await expect(remove('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(prismaMock.cakeProduct.delete).not.toHaveBeenCalled();
  });
});

describe('admin product category and tags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.cakeProduct.findUnique.mockResolvedValue({ id: 'p1', imageUrls: ['/uploads/cake.png'] });
  });

  it('rejects an unknown category', async () => {
    prismaMock.productCategory.findUnique.mockResolvedValue(null);
    await expect(update('p1', { categoryId: 'missing' })).rejects.toMatchObject({ code: 'UNKNOWN_CATEGORY' });
    expect(prismaMock.cakeProduct.update).not.toHaveBeenCalled();
  });

  it('rejects an unknown tag', async () => {
    prismaMock.productTag.count.mockResolvedValue(1);
    await expect(update('p1', { tagIds: ['t1', 'missing'] })).rejects.toMatchObject({ code: 'UNKNOWN_TAG' });
    expect(prismaMock.cakeProduct.update).not.toHaveBeenCalled();
  });

  it('replaces the tag set only when tags are sent', async () => {
    prismaMock.productTag.count.mockResolvedValue(1);
    prismaMock.cakeProduct.update.mockRejectedValue(new Error('stop'));
    await expect(update('p1', { tagIds: ['t1'] })).rejects.toThrow('stop');
    expect(prismaMock.cakeProduct.update.mock.calls[0][0].data.tags).toEqual({ set: [{ id: 't1' }] });

    await expect(update('p1', { priceNis: 90 })).rejects.toThrow('stop');
    expect(prismaMock.cakeProduct.update.mock.calls[1][0].data.tags).toBeUndefined();
  });
});

describe('admin product images', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    unlinkMock.mockResolvedValue(undefined);
    prismaMock.cakeProduct.findUnique.mockResolvedValue({ id: 'p1', imageUrls: ['/uploads/a.png', '/uploads/b.png'] });
    prismaMock.cakeProduct.update.mockResolvedValue(undefined);
  });

  it('rejects an image the product does not have', async () => {
    await expect(setImages('p1', ['https://evil.example/x.png'])).rejects.toMatchObject({ code: 'UNKNOWN_IMAGE' });
    expect(prismaMock.cakeProduct.update).not.toHaveBeenCalled();
  });

  it('reorders by public URL and deletes the images left out', async () => {
    prismaMock.cakeProduct.update.mockRejectedValueOnce(new Error('stop'));
    const publicB = `${env.PUBLIC_API_URL}/uploads/b.png`;
    await expect(setImages('p1', [publicB])).rejects.toThrow('stop');
    expect(prismaMock.cakeProduct.update.mock.calls[0][0].data).toEqual({ imageUrls: ['/uploads/b.png'] });
    expect(unlinkMock).not.toHaveBeenCalled();

    prismaMock.cakeProduct.update.mockResolvedValueOnce({
      id: 'p1',
      imageUrls: ['/uploads/b.png'],
      recipe: [],
      category: { id: 'other', nameEn: 'Other', nameHe: 'אחר' },
      tags: [],
      allergenOverride: false,
      overrideAllergens: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const product = await setImages('p1', [publicB]);
    expect(product.imageUrl).toBe(publicB);
    expect(unlinkMock).toHaveBeenCalledTimes(1);
    expect(unlinkMock).toHaveBeenCalledWith(expect.stringMatching(/a\.png$/));
  });
});
