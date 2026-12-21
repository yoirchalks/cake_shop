import { prisma } from '../lib/prisma.js';
import { HTTP_NOT_FOUND } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { PRODUCT_INCLUDE, toProduct } from '../utils/catalogMappers.js';
import type { ProductDto } from '../types/catalog.js';

export async function listActive(): Promise<ProductDto[]> {
  const products = await prisma.cakeProduct.findMany({
    where: { active: true },
    include: PRODUCT_INCLUDE,
    orderBy: { createdAt: 'asc' },
  });
  return products.map(toProduct);
}

export async function getActiveBySlug(slug: string): Promise<ProductDto> {
  const product = await prisma.cakeProduct.findFirst({ where: { slug, active: true }, include: PRODUCT_INCLUDE });
  if (!product) throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Product not found');
  return toProduct(product);
}
