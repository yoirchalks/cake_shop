// Must match the image types and MAX_PRODUCT_IMAGES the API accepts.
export const PRODUCT_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/avif';
export const MAX_PRODUCT_IMAGES = 8;

export function validProductImages(files: File[], max = MAX_PRODUCT_IMAGES): boolean {
  const types = PRODUCT_IMAGE_TYPES.split(',');
  return (
    files.length > 0 && files.length <= max && files.every((file) => types.includes(file.type))
  );
}
