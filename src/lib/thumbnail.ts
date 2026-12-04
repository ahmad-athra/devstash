import sharp from 'sharp';
import { THUMBNAIL_MAX_SIZE } from './file-upload';

// Images bigger than this (in pixels) are refused instead of decoded, so a tiny
// "decompression bomb" file can't exhaust server memory
const MAX_INPUT_PIXELS = 50_000_000;

// A small WebP version of an uploaded image for cards and the drawer preview:
// at most THUMBNAIL_MAX_SIZE on its longest side, never enlarged, EXIF rotation
// applied and metadata dropped. Animated GIFs use their first frame and SVGs are
// rasterized, so previews never run SVG scripts.
// Throws when the image can't be decoded.
export async function createThumbnail(image: Uint8Array): Promise<Uint8Array> {
  const output = await sharp(image, { animated: false, limitInputPixels: MAX_INPUT_PIXELS })
    .rotate()
    .resize({ width: THUMBNAIL_MAX_SIZE, height: THUMBNAIL_MAX_SIZE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
  return new Uint8Array(output);
}
