import { prisma } from '../lib/prisma.js';
import { toProductLabel } from '../utils/catalogMappers.js';
import type { ProductLabelDto } from '../types/catalog.js';
import type { ProductLabelInput } from '../vals/catalog.js';

export async function listCategories(): Promise<ProductLabelDto[]> {
  return (await prisma.productCategory.findMany({ orderBy: { createdAt: 'asc' } })).map(toProductLabel);
}

export async function createCategory(input: ProductLabelInput): Promise<ProductLabelDto> {
  return toProductLabel(await prisma.productCategory.create({ data: input }));
}

export async function listTags(): Promise<ProductLabelDto[]> {
  return (await prisma.productTag.findMany({ orderBy: { nameEn: 'asc' } })).map(toProductLabel);
}

export async function createTag(input: ProductLabelInput): Promise<ProductLabelDto> {
  return toProductLabel(await prisma.productTag.create({ data: input }));
}
