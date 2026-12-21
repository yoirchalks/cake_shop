import { prisma } from '../lib/prisma.js';
import { toDeliveryStreet } from '../utils/catalogMappers.js';
import type { DeliveryStreetDto } from '../types/catalog.js';
import type { DeliveryStreetInput, DeliveryStreetUpdateInput } from '../vals/catalog.js';

export async function list(includeInactive: boolean): Promise<DeliveryStreetDto[]> {
  const streets = await prisma.deliveryStreet.findMany({
    where: includeInactive ? undefined : { active: true },
    orderBy: { nameEn: 'asc' },
  });
  return streets.map(toDeliveryStreet);
}

export async function create(input: DeliveryStreetInput): Promise<DeliveryStreetDto> {
  return toDeliveryStreet(await prisma.deliveryStreet.create({ data: input }));
}

// Deactivate instead of delete so past orders keep their street.
export async function update(id: string, input: DeliveryStreetUpdateInput): Promise<DeliveryStreetDto> {
  return toDeliveryStreet(await prisma.deliveryStreet.update({ where: { id }, data: input }));
}
