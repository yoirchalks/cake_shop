import type { Prisma, ProductReview } from '@prisma/client';
import { HTTP_FORBIDDEN, HTTP_NOT_FOUND } from '../constants/http.js';
import { prisma } from '../lib/prisma.js';
import type { AdminReviewDto, MyReviewDto, ProductReviewsDto, ReviewDto } from '../types/review.js';
import { ApiError } from '../utils/apiError.js';
import type { ReviewInput } from '../vals/review.js';

function toReview(review: ProductReview): ReviewDto {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    displayName: review.displayName,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
  };
}

async function activeProductId(slug: string): Promise<string> {
  const product = await prisma.cakeProduct.findFirst({ where: { slug, active: true }, select: { id: true } });
  if (!product) throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Product not found');
  return product.id;
}

// A confirmed buyer has a paid order for the cake that reached `completed`.
async function isConfirmedBuyer(userId: string, productId: string): Promise<boolean> {
  const order = await prisma.order.findFirst({
    where: { userId, paymentStatus: 'approved', status: 'completed', items: { some: { productId } } },
    select: { id: true },
  });
  return order !== null;
}

export async function listForProduct(slug: string): Promise<ProductReviewsDto> {
  const productId = await activeProductId(slug);
  const reviews = await prisma.productReview.findMany({
    where: { productId, hidden: false },
    orderBy: { createdAt: 'desc' },
  });
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return {
    averageRating: reviews.length ? Math.round((total / reviews.length) * 10) / 10 : null,
    count: reviews.length,
    reviews: reviews.map(toReview),
  };
}

export async function getMine(slug: string, userId: string): Promise<MyReviewDto> {
  const productId = await activeProductId(slug);
  const [eligible, review] = await Promise.all([
    isConfirmedBuyer(userId, productId),
    prisma.productReview.findUnique({ where: { productId_userId: { productId, userId } } }),
  ]);
  return { eligible, review: review && toReview(review) };
}

// An admin's decision to hide a review stands when its author edits it.
export async function saveMine(slug: string, userId: string, input: ReviewInput): Promise<ReviewDto> {
  const productId = await activeProductId(slug);
  if (!(await isConfirmedBuyer(userId, productId))) {
    throw new ApiError(HTTP_FORBIDDEN, 'NOT_CONFIRMED_BUYER', 'Only customers who received this cake can review it');
  }
  const review = await prisma.productReview.upsert({
    where: { productId_userId: { productId, userId } },
    create: { ...input, productId, userId },
    update: input,
  });
  return toReview(review);
}

export async function deleteMine(slug: string, userId: string): Promise<void> {
  const productId = await activeProductId(slug);
  await prisma.productReview.deleteMany({ where: { productId, userId } });
}

const ADMIN_REVIEW_INCLUDE = {
  product: { select: { id: true, slug: true, nameEn: true, nameHe: true } },
  user: { select: { email: true } },
} satisfies Prisma.ProductReviewInclude;

function toAdminReview(review: Prisma.ProductReviewGetPayload<{ include: typeof ADMIN_REVIEW_INCLUDE }>): AdminReviewDto {
  return { ...toReview(review), hidden: review.hidden, product: review.product, userEmail: review.user.email };
}

export async function listAll(): Promise<AdminReviewDto[]> {
  const reviews = await prisma.productReview.findMany({ include: ADMIN_REVIEW_INCLUDE, orderBy: { createdAt: 'desc' } });
  return reviews.map(toAdminReview);
}

export async function setHidden(id: string, hidden: boolean): Promise<AdminReviewDto> {
  return toAdminReview(await prisma.productReview.update({ where: { id }, data: { hidden }, include: ADMIN_REVIEW_INCLUDE }));
}

export async function remove(id: string): Promise<void> {
  await prisma.productReview.delete({ where: { id } });
}
