import { describe, it, expect } from 'vitest';
import {
  buildContentDisposition,
  buildStorageKey,
  formatFileSize,
  getAcceptAttribute,
  getFileExtension,
  getStoredMimeType,
  getThumbnailKey,
  THUMBNAIL_MAX_SIZE,
  THUMBNAIL_MIME_TYPE,
  isOwnStorageKey,
  isStorageKey,
  isUploadKind,
  matchesFileSignature,
  titleFromFileName,
  toSafeKeyName,
  validateUploadFile,
} from './file-upload';

const MB = 1024 * 1024;
const bytes = (...values: number[]) => new Uint8Array(values);
const text = (value: string) => new TextEncoder().encode(value);

describe('isUploadKind', () => {
  it('accepts file and image only', () => {
    expect(isUploadKind('file')).toBe(true);
    expect(isUploadKind('image')).toBe(true);
    expect(isUploadKind('snippet')).toBe(false);
  });
});

describe('getFileExtension', () => {
  it('returns the lowercased extension', () => {
    expect(getFileExtension('Photo.PNG')).toBe('png');
    expect(getFileExtension('a.tar.gz')).toBe('gz');
  });

  it('returns an empty string without a usable extension', () => {
    expect(getFileExtension('README')).toBe('');
    expect(getFileExtension('.gitignore')).toBe('');
    expect(getFileExtension('trailing.')).toBe('');
  });
});

describe('getAcceptAttribute', () => {
  it('lists dotted extensions for the kind', () => {
    expect(getAcceptAttribute('image')).toBe('.png,.jpg,.jpeg,.gif,.webp,.svg');
    expect(getAcceptAttribute('file').split(',')).toContain('.pdf');
  });
});

describe('formatFileSize', () => {
  it('formats bytes, KB and MB', () => {
    expect(formatFileSize(12)).toBe('12 B');
    expect(formatFileSize(1023)).toBe('1023 B');
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(820 * 1024)).toBe('820 KB');
    expect(formatFileSize(1.5 * MB)).toBe('1.5 MB');
    expect(formatFileSize(5 * MB)).toBe('5 MB');
  });

  it('returns 0 B for zero, negative and non-finite values', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(-5)).toBe('0 B');
    expect(formatFileSize(NaN)).toBe('0 B');
    expect(formatFileSize(Infinity)).toBe('0 B');
  });
});

describe('validateUploadFile', () => {
  it('accepts a valid image and file', () => {
    expect(validateUploadFile({ name: 'a.png', size: 100, type: 'image/png' }, 'image')).toBeNull();
    expect(validateUploadFile({ name: 'a.pdf', size: 100, type: 'application/pdf' }, 'file')).toBeNull();
  });

  it('rejects a blank or too long name', () => {
    expect(validateUploadFile({ name: '  ', size: 1, type: '' }, 'file')).toBe('The file needs a name');
    expect(validateUploadFile({ name: `${'a'.repeat(260)}.pdf`, size: 1, type: '' }, 'file')).toContain('255');
  });

  it('rejects an extension that is not allowed for the kind', () => {
    expect(validateUploadFile({ name: 'a.pdf', size: 1, type: 'application/pdf' }, 'image')).toMatch(/^Images must be one of: \.png/);
    expect(validateUploadFile({ name: 'a.exe', size: 1, type: '' }, 'file')).toMatch(/^Files must be one of/);
    expect(validateUploadFile({ name: 'noext', size: 1, type: '' }, 'file')).not.toBeNull();
  });

  it('rejects a MIME type that does not match the extension', () => {
    expect(validateUploadFile({ name: 'a.png', size: 1, type: 'text/html' }, 'image')).toBe("This doesn't look like a .png file");
  });

  it('accepts an empty or octet-stream MIME type, and is case-insensitive', () => {
    expect(validateUploadFile({ name: 'a.md', size: 1, type: '' }, 'file')).toBeNull();
    expect(validateUploadFile({ name: 'a.yaml', size: 1, type: 'application/octet-stream' }, 'file')).toBeNull();
    expect(validateUploadFile({ name: 'a.png', size: 1, type: 'IMAGE/PNG' }, 'image')).toBeNull();
  });

  it('accepts alternative MIME types browsers report', () => {
    expect(validateUploadFile({ name: 'a.csv', size: 1, type: 'application/vnd.ms-excel' }, 'file')).toBeNull();
    expect(validateUploadFile({ name: 'a.md', size: 1, type: 'text/plain' }, 'file')).toBeNull();
  });

  it('rejects empty files', () => {
    expect(validateUploadFile({ name: 'a.txt', size: 0, type: 'text/plain' }, 'file')).toBe('The file is empty');
  });

  it('enforces the size limit per kind, inclusive at the boundary', () => {
    expect(validateUploadFile({ name: 'a.png', size: 5 * MB, type: 'image/png' }, 'image')).toBeNull();
    expect(validateUploadFile({ name: 'a.png', size: 5 * MB + 1, type: 'image/png' }, 'image')).toBe('Images can be up to 5 MB');
    expect(validateUploadFile({ name: 'a.pdf', size: 10 * MB, type: 'application/pdf' }, 'file')).toBeNull();
    expect(validateUploadFile({ name: 'a.pdf', size: 10 * MB + 1, type: 'application/pdf' }, 'file')).toBe('Files can be up to 10 MB');
  });
});

describe('getStoredMimeType', () => {
  it('derives the type from the extension, never from the client', () => {
    expect(getStoredMimeType('a.JPG')).toBe('image/jpeg');
    expect(getStoredMimeType('a.svg')).toBe('image/svg+xml');
    expect(getStoredMimeType('a.yml')).toBe('application/x-yaml');
    expect(getStoredMimeType('a.pdf')).toBe('application/pdf');
  });

  it('falls back to octet-stream for unknown extensions', () => {
    expect(getStoredMimeType('a.exe')).toBe('application/octet-stream');
    expect(getStoredMimeType('noext')).toBe('application/octet-stream');
  });
});

describe('matchesFileSignature', () => {
  it('checks png, jpeg, gif and pdf magic bytes', () => {
    expect(matchesFileSignature('a.png', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe(true);
    expect(matchesFileSignature('a.png', text('<html>'))).toBe(false);
    expect(matchesFileSignature('a.jpg', bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true);
    expect(matchesFileSignature('a.jpeg', bytes(0xff, 0xd8))).toBe(false);
    expect(matchesFileSignature('a.gif', text('GIF89a'))).toBe(true);
    expect(matchesFileSignature('a.gif', text('nope'))).toBe(false);
    expect(matchesFileSignature('a.pdf', text('%PDF-1.7'))).toBe(true);
    expect(matchesFileSignature('a.pdf', text('hello'))).toBe(false);
  });

  it('checks the RIFF + WEBP markers for webp', () => {
    expect(matchesFileSignature('a.webp', text('RIFF\0\0\0\0WEBPVP8 '))).toBe(true);
    expect(matchesFileSignature('a.webp', text('RIFF\0\0\0\0WAVEfmt '))).toBe(false);
    expect(matchesFileSignature('a.webp', text('RIFF'))).toBe(false);
  });

  it('looks for an <svg tag in the first 1 KB, case-insensitive', () => {
    expect(matchesFileSignature('a.svg', text('<?xml version="1.0"?><SVG xmlns="x"></SVG>'))).toBe(true);
    expect(matchesFileSignature('a.svg', text('<html></html>'))).toBe(false);
    expect(matchesFileSignature('a.svg', text(`${' '.repeat(1100)}<svg>`))).toBe(false);
  });

  it('rejects empty bytes for signature types and accepts any bytes for text types', () => {
    expect(matchesFileSignature('a.png', new Uint8Array())).toBe(false);
    expect(matchesFileSignature('a.txt', new Uint8Array())).toBe(true);
    expect(matchesFileSignature('a.json', text('{}'))).toBe(true);
  });
});

describe('toSafeKeyName', () => {
  it('keeps simple names and lowercases the extension', () => {
    expect(toSafeKeyName('report-1.PDF')).toBe('report-1.pdf');
  });

  it('replaces unsafe characters and collapses dashes', () => {
    expect(toSafeKeyName('my  file (final)!.png')).toBe('my-file-final.png');
    expect(toSafeKeyName('../../etc/passwd.txt')).toBe('etc-passwd.txt');
  });

  it('falls back to "file" when nothing usable remains', () => {
    expect(toSafeKeyName('日本語.png')).toBe('file.png');
    expect(toSafeKeyName('???')).toBe('file');
  });

  it('truncates the base name to 80 characters', () => {
    expect(toSafeKeyName(`${'a'.repeat(200)}.md`)).toBe(`${'a'.repeat(80)}.md`);
  });
});

describe('storage keys', () => {
  it('builds a key from owner, kind, id and safe name', () => {
    expect(buildStorageKey('user-1', 'image', 'abc', 'My Photo.PNG')).toBe('users/user-1/image/abc-My-Photo.png');
  });
});

describe('buildContentDisposition', () => {
  it('builds an ASCII header with the UTF-8 filename', () => {
    expect(buildContentDisposition('report.pdf', 'attachment')).toBe(
      `attachment; filename="report.pdf"; filename*=UTF-8''report.pdf`,
    );
  });

  it('replaces non-ASCII and quote characters in the fallback and percent-encodes the real name', () => {
    const header = buildContentDisposition('na"me é.png', 'inline');
    expect(header).toBe(`inline; filename="na_me _.png"; filename*=UTF-8''na%22me%20%C3%A9.png`);
  });

  it('encodes characters encodeURIComponent leaves alone', () => {
    expect(buildContentDisposition("a'(b)*.txt", 'inline')).toContain("filename*=UTF-8''a%27%28b%29%2A.txt");
  });
});

describe('titleFromFileName', () => {
  it('drops the extension', () => {
    expect(titleFromFileName('Quarterly report.pdf')).toBe('Quarterly report');
    expect(titleFromFileName('a.b.txt')).toBe('a.b');
  });

  it('keeps names without an extension, and dotfiles', () => {
    expect(titleFromFileName('README')).toBe('README');
    expect(titleFromFileName('.env')).toBe('.env');
  });
});

describe('isOwnStorageKey', () => {
  it("accepts keys under the user's own folder", () => {
    expect(isOwnStorageKey('users/u1/image/abc-photo.png', 'u1')).toBe(true);
  });

  it("rejects other users' folders, lookalike prefixes and invalid keys", () => {
    expect(isOwnStorageKey('users/u2/image/abc-photo.png', 'u1')).toBe(false);
    expect(isOwnStorageKey('users/u10/image/abc-photo.png', 'u1')).toBe(false);
    expect(isOwnStorageKey('users/u1/../u2/file/a.pdf', 'u1')).toBe(false);
    expect(isOwnStorageKey('#mock-url-png', 'u1')).toBe(false);
    expect(isOwnStorageKey(null, 'u1')).toBe(false);
    expect(isOwnStorageKey('users//file/a.pdf', '')).toBe(false);
  });
});

describe('isStorageKey', () => {
  it('accepts keys of uploaded files', () => {
    expect(isStorageKey('users/u1/image/abc-photo.png')).toBe(true);
  });

  it('rejects placeholders, empty values and traversal', () => {
    expect(isStorageKey('#mock-url-png')).toBe(false);
    expect(isStorageKey('https://example.com/a.png')).toBe(false);
    expect(isStorageKey('users/../secret')).toBe(false);
    expect(isStorageKey('')).toBe(false);
    expect(isStorageKey(null)).toBe(false);
    expect(isStorageKey(undefined)).toBe(false);
  });
});

describe('thumbnails', () => {
  it('stores the thumbnail next to the image as a .thumb.webp', () => {
    expect(getThumbnailKey('users/u1/image/abc-photo.png')).toBe('users/u1/image/abc-photo.png.thumb.webp');
  });

  it('exposes the thumbnail limits', () => {
    expect(THUMBNAIL_MAX_SIZE).toBe(640);
    expect(THUMBNAIL_MIME_TYPE).toBe('image/webp');
  });
});
