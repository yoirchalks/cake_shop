import { API_BASE_URL } from './api';

// Uploaded images are served by the API host outside /api; a relative API URL means this origin.
const API_ORIGIN = new URL(API_BASE_URL, globalThis.location.origin).origin;

export function withApiHost(imageUrl: string): string {
  return imageUrl.startsWith('/') ? `${API_ORIGIN}${imageUrl}` : imageUrl;
}

// Undoes withApiHost, for sending an image URL back to the API.
export function withoutApiHost(imageUrl: string): string {
  return imageUrl.startsWith(`${API_ORIGIN}/`) ? imageUrl.slice(API_ORIGIN.length) : imageUrl;
}

export function withImageHosts<T extends { imageUrl: string; imageUrls: string[] }>(product: T): T {
  return {
    ...product,
    imageUrl: withApiHost(product.imageUrl),
    imageUrls: product.imageUrls.map(withApiHost),
  };
}
