import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reviewInputSchema } from '../vals/review.js';

const prismaMock = vi.hoisted(() => ({
  cakeProduct: { findFirst: vi.fn() },
  order: { findFirst: vi.fn() },
  productReview: { findMany: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock('../lib/prisma.js', () => ({ prisma: prismaMock }));

const { getMine, listForProduct, saveMine } = await import('./reviews.service.js');

const NOW = new Date('2026-12-20T10:00:00Z');
function review(rating: number) {
  return { id: `r${rating}`, rating, comment: null, displayName: 'Dana', hidden: false, createdAt: NOW, updatedAt: NOW };
}
const input = { rating: 5, comment: 'Lovely', displayName: 'Dana' };

describe('product reviews', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.cakeProduct.findFirst.mockResolvedValue({ id: 'p1' });
  });

  it('only lets customers with a completed, paid order for the cake review it', async () => {
    prismaMock.order.findFirst.mockResolvedValue(null);
    await expect(saveMine('choc', 'u1', input)).rejects.toMatchObject({ code: 'NOT_CONFIRMED_BUYER' });
    expect(prismaMock.productReview.upsert).not.toHaveBeenCalled();
    expect(prismaMock.order.findFirst.mock.calls[0][0].where).toEqual({
      userId: 'u1',
      paymentStatus: 'approved',
      status: 'completed',
      items: { some: { productId: 'p1' } },
    });
  });

  it('creates or updates the buyer’s single review of the cake', async () => {
    prismaMock.order.findFirst.mockResolvedValue({ id: 'o1' });
    prismaMock.productReview.upsert.mockResolvedValue(review(5));
    await saveMine('choc', 'u1', input);
    const call = prismaMock.productReview.upsert.mock.calls[0][0];
    expect(call.where).toEqual({ productId_userId: { productId: 'p1', userId: 'u1' } });
    expect(call.update).toEqual(input);
    expect(call.update).not.toHaveProperty('hidden');
  });

  it('rejects reviews of a cake that is not in the shop', async () => {
    prismaMock.cakeProduct.findFirst.mockResolvedValue(null);
    await expect(saveMine('gone', 'u1', input)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('reports eligibility with the customer’s existing review', async () => {
    prismaMock.order.findFirst.mockResolvedValue({ id: 'o1' });
    prismaMock.productReview.findUnique.mockResolvedValue(review(4));
    expect(await getMine('choc', 'u1')).toMatchObject({ eligible: true, review: { rating: 4 } });
  });

  it('averages only visible reviews, to one decimal', async () => {
    prismaMock.productReview.findMany.mockResolvedValue([review(5), review(4), review(4)]);
    const result = await listForProduct('choc');
    expect(prismaMock.productReview.findMany.mock.calls[0][0].where).toEqual({ productId: 'p1', hidden: false });
    expect(result).toMatchObject({ averageRating: 4.3, count: 3 });
  });

  it('has no average without reviews', async () => {
    prismaMock.productReview.findMany.mockResolvedValue([]);
    expect(await listForProduct('choc')).toEqual({ averageRating: null, count: 0, reviews: [] });
  });
});

describe('review input', () => {
  it('accepts whole-star ratings from 1 to 5 only', () => {
    for (const rating of [0, 6, 4.5]) {
      expect(reviewInputSchema.safeParse({ ...input, rating }).success).toBe(false);
    }
    expect(reviewInputSchema.safeParse({ ...input, rating: 1 }).success).toBe(true);
  });

  it('stores a blank comment as none and requires a display name', () => {
    expect(reviewInputSchema.parse({ rating: 3, comment: '  ', displayName: ' Dana ' })).toEqual({
      rating: 3,
      comment: null,
      displayName: 'Dana',
    });
    expect(reviewInputSchema.safeParse({ rating: 3, displayName: ' ' }).success).toBe(false);
  });
});
