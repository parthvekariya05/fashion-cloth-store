import cloudinary, { cloudinaryEnabled } from '../config/cloudinary.js';
import AppError from '../utils/AppError.js';

// Checks the real file type from its first bytes (file name and header can be faked).
export function detectImageType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null; // SVG and everything else is refused
}

export async function uploadProductImage(file) {
  if (!cloudinaryEnabled) throw new AppError('Image upload is not configured on the server', 503);
  if (!file) throw new AppError('Choose an image file (field name: image)', 400);
  if (!detectImageType(file.buffer)) throw new AppError('Only JPG, PNG or WebP images are allowed', 400);

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'fashion-cloth-store/products', resource_type: 'image', allowed_formats: ['jpg', 'png', 'webp'] },
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(file.buffer);
  });

  return { url: result.secure_url, publicId: result.public_id };
}