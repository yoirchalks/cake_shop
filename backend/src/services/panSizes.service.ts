import { HTTP_CONFLICT, HTTP_NOT_FOUND } from '../constants/http.js';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { toPanSize } from '../utils/catalogMappers.js';
import type { PanSizeDto } from '../types/catalog.js';
import type { PanSizeInput } from '../vals/catalog.js';

// Language-neutral, so a product's fixedSize reads the same on any page.
export function panSizeLabel({ shape, widthCm, lengthCm, heightCm }: Omit<PanSizeInput, 'nameEn' | 'nameHe'>): string {
  return shape === 'rect' ? `${lengthCm}×${widthCm}×${heightCm} cm` : `Ø${widthCm}×${heightCm} cm`;
}

export async function list(): Promise<PanSizeDto[]> {
  return (await prisma.panSize.findMany({ orderBy: { createdAt: 'asc' } })).map(toPanSize);
}

export async function create(input: PanSizeInput): Promise<PanSizeDto> {
  return toPanSize(await prisma.panSize.create({ data: { ...input, label: panSizeLabel(input) } }));
}

// Products keep only the label, so a pan still in use would leave them without one.
export async function remove(id: string): Promise<void> {
  const pan = await prisma.panSize.findUnique({ where: { id } });
  if (!pan) {
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Pan size not found');
  }
  const inUse = await prisma.cakeProduct.count({ where: { fixedSize: pan.label } });
  if (inUse > 0) {
    throw new ApiError(HTTP_CONFLICT, 'PAN_SIZE_IN_USE', 'Products still use this pan size');
  }
  await prisma.panSize.delete({ where: { id } });
}
