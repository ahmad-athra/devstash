import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { createThumbnail } from './thumbnail';

async function makePng(width: number, height: number): Promise<Uint8Array> {
  const buffer = await sharp({
    create: { width, height, channels: 3, background: { r: 200, g: 40, b: 40 } },
  })
    .png()
    .toBuffer();
  return new Uint8Array(buffer);
}

describe('createThumbnail', () => {
  it('shrinks a large image to a WebP of at most 640px on the longest side', async () => {
    const output = await createThumbnail(await makePng(2000, 1000));

    const meta = await sharp(output).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(640);
    expect(meta.height).toBe(320);
  });

  it('handles a tall image', async () => {
    const meta = await sharp(await createThumbnail(await makePng(500, 1500))).metadata();

    expect(meta.height).toBe(640);
    expect(meta.width).toBeLessThanOrEqual(640);
  });

  it('does not enlarge a small image', async () => {
    const meta = await sharp(await createThumbnail(await makePng(100, 50))).metadata();

    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(50);
  });

  it('throws for bytes that are not an image', async () => {
    await expect(createThumbnail(new TextEncoder().encode('definitely not an image'))).rejects.toThrow();
  });
});
