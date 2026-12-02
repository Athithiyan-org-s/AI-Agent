import { describe, expect, it } from 'vitest';
import { getAvatarFormat } from './avatar-image';

describe('avatar image format detection', () => {
  it.each([
    [
      'PNG',
      new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x48,
        0x44, 0x52, 0, 0, 0, 0, 0, 0, 0, 0,
      ]),
      { contentType: 'image/png', extension: 'png' },
    ],
    [
      'JPEG',
      new Uint8Array([0xff, 0xd8, 0xff, 0, 0xff, 0xd9]),
      { contentType: 'image/jpeg', extension: 'jpg' },
    ],
    [
      'WebP',
      new Uint8Array([
        0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0,
      ]),
      { contentType: 'image/webp', extension: 'webp' },
    ],
  ])('detects %s from its contents', (_name, bytes, format) => {
    expect(getAvatarFormat(bytes)).toEqual(format);
  });

  it('rejects file content that only claims an image MIME type', () => {
    expect(
      getAvatarFormat(new TextEncoder().encode('not an image/png')),
    ).toBeNull();
  });
});
