import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

// The secret stays on the server; uploads go through the admin API, not the browser.
cloudinary.config({
  cloud_name: env.CLOUD_NAME,
  api_key: env.CLOUD_API_KEY,
  api_secret: env.CLOUD_API_SECRET,
  secure: true,
});

export const CLOUDINARY_FOLDER = 'cake_shop';

export function isCloudinaryConfigured(): boolean {
  return Boolean(env.CLOUD_NAME && env.CLOUD_API_KEY && env.CLOUD_API_SECRET);
}

export { cloudinary };
