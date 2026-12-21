import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({ cakeProduct: { findUnique: vi.fn(), delete: vi.fn() } }));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));
const unlinkMock = vi.hoisted(() => vi.fn());
vi.mock('node:fs/promises', () => ({ unlink: unlinkMock }));

const { remove } = await import('./adminProducts.service.js');

describe('admin product removal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    unlinkMock.mockResolvedValue(undefined);
  });

  it('deletes the product and its uploaded image', async () => {
    prismaMock.cakeProduct.findUnique.mockResolvedValue({ id: 'p1', imageUrl: '/uploads/cake.png' });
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
