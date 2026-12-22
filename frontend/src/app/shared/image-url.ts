import { API_BASE_URL } from './api';

// Uploaded images are served by the API host outside /api; a relative API URL means this origin.
const API_ORIGIN = new URL(API_BASE_URL, globalThis.location.origin).origin;

export function withApiHost(imageUrl: string): string {
  return imageUrl.startsWith('/') ? `${API_ORIGIN}${imageUrl}` : imageUrl;
}
