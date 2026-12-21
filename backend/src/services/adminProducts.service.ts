import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { HTTP_BAD_REQUEST, HTTP_NOT_FOUND } from '../constants/http.js';
import { UPLOADS_URL_PATH } from '../constants/upload.js';
import { ApiError } from '../utils/apiError.js';
import { PRODUCT_INCLUDE, toAdminProduct } from '../utils/catalogMappers.js';
import { slugify } from '../utils/slug.js';
import type { AdminProductDto } from '../types/catalog.js';
import type { ProductInput, ProductUpdateInput } from '../vals/catalog.js';

function imagePath(file: Express.Multer.File): string {
  return `${UPLOADS_URL_PATH}/${file.filename}`;
}

// Best-effort: a leftover file is harmless, a failed request is not.
async function removeUpload(imageUrl: string | undefined): Promise<void> {
  if (!imageUrl?.startsWith(`${UPLOADS_URL_PATH}/`)) return;
  await unlink(path.resolve(env.UPLOAD_DIR, path.basename(imageUrl))).catch(() => undefined);
}

async function uniqueSlug(nameEn: string): Promise<string> {
  const base = slugify(nameEn) || 'cake';
  let candidate = base;
  for (let suffix = 2; await prisma.cakeProduct.findUnique({ where: { slug: candidate } }); suffix += 1) {
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export async function listAll(): Promise<AdminProductDto[]> {
  const products = await prisma.cakeProduct.findMany({ include: PRODUCT_INCLUDE, orderBy: { createdAt: 'asc' } });
  return products.map(toAdminProduct);
}

export async function create(input: ProductInput, file: Express.Multer.File | undefined): Promise<AdminProductDto> {
  if (!file) {
    throw new ApiError(HTTP_BAD_REQUEST, 'IMAGE_REQUIRED', 'A product image is required');
  }
  const imageUrl = imagePath(file);
  try {
    const product = await prisma.cakeProduct.create({
      data: { ...input, slug: await uniqueSlug(input.nameEn), imageUrl },
      include: PRODUCT_INCLUDE,
    });
    return toAdminProduct(product);
  } catch (error) {
    await removeUpload(imageUrl);
    throw error;
  }
}

export async function update(
  id: string,
  input: ProductUpdateInput,
  file: Express.Multer.File | undefined,
): Promise<AdminProductDto> {
  const existing = await prisma.cakeProduct.findUnique({ where: { id } });
  if (!existing) {
    await removeUpload(file && imagePath(file));
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Product not found');
  }
  const imageUrl = file ? imagePath(file) : undefined;
  try {
    const product = await prisma.cakeProduct.update({
      where: { id },
      data: { ...input, imageUrl },
      include: PRODUCT_INCLUDE,
    });
    if (imageUrl) await removeUpload(existing.imageUrl);
    return toAdminProduct(product);
  } catch (error) {
    await removeUpload(imageUrl);
    throw error;
  }
}

export async function setActive(id: string, active: boolean): Promise<AdminProductDto> {
  return toAdminProduct(await prisma.cakeProduct.update({ where: { id }, data: { active }, include: PRODUCT_INCLUDE }));
}

// Order items keep their name and price snapshot; the recipe is removed with the product.
export async function remove(id: string): Promise<void> {
  const existing = await prisma.cakeProduct.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Product not found');
  }
  await prisma.cakeProduct.delete({ where: { id } });
  await removeUpload(existing.imageUrl);
}
