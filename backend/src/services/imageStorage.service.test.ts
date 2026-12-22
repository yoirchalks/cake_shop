import { beforeEach, describe, expect, it, vi } from 'vitest';

const fsMock = vi.hoisted(() => ({ unlink: vi.fn(), writeFile: vi.fn() }));
const cloudinaryMock = vi.hoisted(() => ({
  isCloudinaryConfigured: vi.fn(),
  CLOUDINARY_FOLDER: 'cake_shop',
  cloudinary: { uploader: { upload_stream: vi.fn(), destroy: vi.fn() } },
}));

vi.mock('node:fs/promises', () => fsMock);
vi.mock('../lib/cloudinary.js', () => cloudinaryMock);
vi.mock('../config/env.js', () => ({ env: { UPLOAD_DIR: 'uploads' } }));

const { cloudinaryPublicId, deleteProductImage, saveProductImage } = await import('./imageStorage.service.js');

const file = { buffer: Buffer.from('image'), mimetype: 'image/png' } as Express.Multer.File;
const cloudinaryUrl = 'https://res.cloudinary.com/demo/image/upload/v1712/cake_shop/abc123.png';

type UploadCallback = (error?: unknown, result?: { secure_url: string }) => void;

function uploadResult(error: unknown, result?: { secure_url: string }): void {
  cloudinaryMock.cloudinary.uploader.upload_stream.mockImplementation((_options: unknown, callback: UploadCallback) => ({
    end: () => callback(error, result),
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  fsMock.unlink.mockResolvedValue(undefined);
  fsMock.writeFile.mockResolvedValue(undefined);
  cloudinaryMock.cloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });
});

describe('product image storage', () => {
  it('uploads to Cloudinary when configured', async () => {
    cloudinaryMock.isCloudinaryConfigured.mockReturnValue(true);
    uploadResult(undefined, { secure_url: cloudinaryUrl });
    await expect(saveProductImage(file)).resolves.toBe(cloudinaryUrl);
    expect(cloudinaryMock.cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: 'cake_shop', resource_type: 'image' }),
      expect.any(Function),
    );
    expect(fsMock.writeFile).not.toHaveBeenCalled();
  });

  it('reports a failed Cloudinary upload', async () => {
    cloudinaryMock.isCloudinaryConfigured.mockReturnValue(true);
    uploadResult(new Error('boom'));
    await expect(saveProductImage(file)).rejects.toMatchObject({ code: 'UPLOAD_FAILED' });
  });

  it('stores on disk under a random name without Cloudinary', async () => {
    cloudinaryMock.isCloudinaryConfigured.mockReturnValue(false);
    const url = await saveProductImage(file);
    expect(url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.png$/);
    expect(fsMock.writeFile).toHaveBeenCalledWith(expect.stringMatching(/uploads\/[0-9a-f-]{36}\.png$/), file.buffer);
  });

  it('deletes Cloudinary images by public ID and local images from disk', async () => {
    cloudinaryMock.isCloudinaryConfigured.mockReturnValue(true);
    await deleteProductImage(cloudinaryUrl);
    expect(cloudinaryMock.cloudinary.uploader.destroy).toHaveBeenCalledWith('cake_shop/abc123');
    await deleteProductImage('/uploads/cake.png');
    expect(fsMock.unlink).toHaveBeenCalledWith(expect.stringMatching(/uploads\/cake\.png$/));
  });

  it('does not fail when Cloudinary deletion fails', async () => {
    cloudinaryMock.isCloudinaryConfigured.mockReturnValue(true);
    cloudinaryMock.cloudinary.uploader.destroy.mockRejectedValue(new Error('boom'));
    await expect(deleteProductImage(cloudinaryUrl)).resolves.toBeUndefined();
  });

  it('only treats Cloudinary upload URLs as Cloudinary images', () => {
    expect(cloudinaryPublicId(cloudinaryUrl)).toBe('cake_shop/abc123');
    expect(cloudinaryPublicId('https://example.com/upload/cake.png')).toBeNull();
    expect(cloudinaryPublicId('/uploads/cake.png')).toBeNull();
  });
});
