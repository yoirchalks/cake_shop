import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

const MAX_IMAGE_SIDE = 2000;

// Downscales a photo and re-encodes it as JPEG, so any format the browser can decode can be scanned.
export async function toJpegBase64(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
}

export function scanErrorKey(error: unknown, fallbackKey: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallbackKey;
  }
  if (error.status === 0) {
    return 'SCAN.SERVER_UNREACHABLE';
  }
  if (error.status === HttpStatusCode.Unauthorized || error.status === HttpStatusCode.Forbidden) {
    return 'SCAN.NOT_AUTHORIZED';
  }
  return fallbackKey;
}
