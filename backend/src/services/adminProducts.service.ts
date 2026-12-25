import { prisma } from '../lib/prisma.js';
import { HTTP_BAD_REQUEST, HTTP_CONFLICT, HTTP_NOT_FOUND } from '../constants/http.js';
import { MAX_PRODUCT_IMAGES } from '../constants/upload.js';
import { ApiError } from '../utils/apiError.js';
import { deleteProductImage, saveProductImage } from './imageStorage.service.js';
import { PRODUCT_INCLUDE, publicImageUrl, toAdminProduct } from '../utils/catalogMappers.js';
import { slugify } from '../utils/slug.js';
import type { AdminProductDto } from '../types/catalog.js';
import type { ProductInput, ProductUpdateInput } from '../vals/catalog.js';

async function uniqueSlug(nameEn: string): Promise<string> {
  const base = slugify(nameEn) || 'cake';
  let candidate = base;
  for (let suffix = 2; await prisma.cakeProduct.findUnique({ where: { slug: candidate } }); suffix += 1) {
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

async function assertLabelsExist(categoryId: string | undefined, tagIds: string[] | undefined): Promise<void> {
  if (categoryId && !(await prisma.productCategory.findUnique({ where: { id: categoryId } }))) {
    throw new ApiError(HTTP_BAD_REQUEST, 'UNKNOWN_CATEGORY', 'Category not found');
  }
  if (tagIds?.length && (await prisma.productTag.count({ where: { id: { in: tagIds } } })) !== tagIds.length) {
    throw new ApiError(HTTP_BAD_REQUEST, 'UNKNOWN_TAG', 'Tag not found');
  }
}

async function findOrThrow(id: string) {
  const product = await prisma.cakeProduct.findUnique({ where: { id } });
  if (!product) {
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Product not found');
  }
  return product;
}

async function deleteImages(urls: string[]): Promise<void> {
  await Promise.all(urls.map(deleteProductImage));
}

// If one upload fails, the ones already stored are removed.
async function saveImages(files: Express.Multer.File[]): Promise<string[]> {
  const results = await Promise.allSettled(files.map(saveProductImage));
  const saved = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) {
    await deleteImages(saved);
    throw failure.reason;
  }
  return saved;
}

function assertImageCount(count: number): void {
  if (count > MAX_PRODUCT_IMAGES) {
    throw new ApiError(HTTP_BAD_REQUEST, 'TOO_MANY_IMAGES', `A product can have at most ${MAX_PRODUCT_IMAGES} images`);
  }
}

export async function listAll(): Promise<AdminProductDto[]> {
  const products = await prisma.cakeProduct.findMany({ include: PRODUCT_INCLUDE, orderBy: { createdAt: 'asc' } });
  return products.map(toAdminProduct);
}

export async function create(input: ProductInput, files: Express.Multer.File[]): Promise<AdminProductDto> {
  if (!files.length) {
    throw new ApiError(HTTP_BAD_REQUEST, 'IMAGE_REQUIRED', 'A product image is required');
  }
  assertImageCount(files.length);
  const { tagIds, ...fields } = input;
  await assertLabelsExist(fields.categoryId, tagIds);
  const imageUrls = await saveImages(files);
  try {
    const product = await prisma.cakeProduct.create({
      data: {
        ...fields,
        slug: await uniqueSlug(input.nameEn),
        imageUrls,
        tags: { connect: tagIds.map((id) => ({ id })) },
      },
      include: PRODUCT_INCLUDE,
    });
    return toAdminProduct(product);
  } catch (error) {
    await deleteImages(imageUrls);
    throw error;
  }
}

export async function update(id: string, input: ProductUpdateInput): Promise<AdminProductDto> {
  await findOrThrow(id);
  const { tagIds, ...fields } = input;
  await assertLabelsExist(fields.categoryId, tagIds);
  const product = await prisma.cakeProduct.update({
    where: { id },
    data: { ...fields, tags: tagIds && { set: tagIds.map((tagId) => ({ id: tagId })) } },
    include: PRODUCT_INCLUDE,
  });
  return toAdminProduct(product);
}

export async function addImages(id: string, files: Express.Multer.File[]): Promise<AdminProductDto> {
  if (!files.length) {
    throw new ApiError(HTTP_BAD_REQUEST, 'IMAGE_REQUIRED', 'A product image is required');
  }
  const existing = await findOrThrow(id);
  assertImageCount(existing.imageUrls.length + files.length);
  const added = await saveImages(files);
  try {
    const product = await prisma.cakeProduct.update({
      where: { id },
      data: { imageUrls: { push: added } },
      include: PRODUCT_INCLUDE,
    });
    return toAdminProduct(product);
  } catch (error) {
    await deleteImages(added);
    throw error;
  }
}

// Takes stored or public URLs; the first becomes the cover and any left out are deleted.
export async function setImages(id: string, requestedUrls: string[]): Promise<AdminProductDto> {
  const existing = await findOrThrow(id);
  const storedByUrl = new Map(
    existing.imageUrls.flatMap((url) => [
      [url, url],
      [publicImageUrl(url), url],
    ]),
  );
  const imageUrls = [...new Set(requestedUrls.map((url) => storedByUrl.get(url)))];
  if (imageUrls.length !== requestedUrls.length || imageUrls.some((url) => url === undefined)) {
    throw new ApiError(HTTP_BAD_REQUEST, 'UNKNOWN_IMAGE', 'Image not found on this product');
  }
  const kept = imageUrls as string[];
  const product = await prisma.cakeProduct.update({
    where: { id },
    data: { imageUrls: kept },
    include: PRODUCT_INCLUDE,
  });
  await deleteImages(existing.imageUrls.filter((url) => !kept.includes(url)));
  return toAdminProduct(product);
}

export async function setActive(id: string, active: boolean): Promise<AdminProductDto> {
  return toAdminProduct(await prisma.cakeProduct.update({ where: { id }, data: { active }, include: PRODUCT_INCLUDE }));
}

export async function changeFreezerStock(id: string, change: number): Promise<AdminProductDto> {
  await findOrThrow(id);
  // Conditional when taking out, so stock never drops below what is really in the freezer.
  const changed = await prisma.cakeProduct.updateMany({
    where: { id, freezerStock: { gte: Math.max(0, -change) } },
    data: { freezerStock: { increment: change } },
  });
  if (changed.count !== 1) {
    throw new ApiError(HTTP_CONFLICT, 'FREEZER_STOCK_TOO_LOW', 'The freezer has fewer of this cake than that');
  }
  return toAdminProduct(await prisma.cakeProduct.findUniqueOrThrow({ where: { id }, include: PRODUCT_INCLUDE }));
}

// Order items keep their name and price snapshot; the recipe is removed with the product.
export async function remove(id: string): Promise<void> {
  const existing = await findOrThrow(id);
  await prisma.cakeProduct.delete({ where: { id } });
  await deleteImages(existing.imageUrls);
}
