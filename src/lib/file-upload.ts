// File / image upload rules, shared by the upload form (client) and the upload,
// create and download routes (server).

export const UPLOAD_KINDS = ['file', 'image'] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

export function isUploadKind(value: string): value is UploadKind {
  return (UPLOAD_KINDS as readonly string[]).includes(value);
}

const MB = 1024 * 1024;

// Extension -> the MIME type it is stored and served as, plus the types browsers
// report for it. An empty type or application/octet-stream is also accepted, since
// browsers often don't know .md, .yaml, .toml or .ini.
interface ExtensionRule {
  mimeType: string;
  accepted: readonly string[];
}

interface UploadRule {
  label: string;
  maxSize: number;
  extensions: Record<string, ExtensionRule>;
}

export const UPLOAD_RULES: Record<UploadKind, UploadRule> = {
  image: {
    label: 'Image',
    maxSize: 5 * MB,
    extensions: {
      png: { mimeType: 'image/png', accepted: ['image/png'] },
      jpg: { mimeType: 'image/jpeg', accepted: ['image/jpeg'] },
      jpeg: { mimeType: 'image/jpeg', accepted: ['image/jpeg'] },
      gif: { mimeType: 'image/gif', accepted: ['image/gif'] },
      webp: { mimeType: 'image/webp', accepted: ['image/webp'] },
      svg: { mimeType: 'image/svg+xml', accepted: ['image/svg+xml'] },
    },
  },
  file: {
    label: 'File',
    maxSize: 10 * MB,
    extensions: {
      pdf: { mimeType: 'application/pdf', accepted: ['application/pdf'] },
      txt: { mimeType: 'text/plain', accepted: ['text/plain'] },
      md: { mimeType: 'text/markdown', accepted: ['text/markdown', 'text/x-markdown', 'text/plain'] },
      json: { mimeType: 'application/json', accepted: ['application/json'] },
      yaml: { mimeType: 'application/x-yaml', accepted: ['application/x-yaml', 'text/yaml', 'application/yaml', 'text/x-yaml'] },
      yml: { mimeType: 'application/x-yaml', accepted: ['application/x-yaml', 'text/yaml', 'application/yaml', 'text/x-yaml'] },
      xml: { mimeType: 'application/xml', accepted: ['application/xml', 'text/xml'] },
      // Windows reports .csv as an Excel type when Excel is installed
      csv: { mimeType: 'text/csv', accepted: ['text/csv', 'application/vnd.ms-excel'] },
      toml: { mimeType: 'application/toml', accepted: ['application/toml', 'text/plain'] },
      ini: { mimeType: 'text/plain', accepted: ['text/plain'] },
    },
  },
};

const UNKNOWN_MIME_TYPES = new Set(['', 'application/octet-stream']);

export const MAX_UPLOAD_SIZE = Math.max(...UPLOAD_KINDS.map((kind) => UPLOAD_RULES[kind].maxSize));

export const MAX_UPLOAD_FILE_NAME_LENGTH = 255;

// Lowercased extension without the dot ("" when there is none)
export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 && dot < fileName.length - 1 ? fileName.slice(dot + 1).toLowerCase() : '';
}

export function getAllowedExtensions(kind: UploadKind): string[] {
  return Object.keys(UPLOAD_RULES[kind].extensions);
}

// Value for an <input type="file" accept> attribute
export function getAcceptAttribute(kind: UploadKind): string {
  return getAllowedExtensions(kind).map((ext) => `.${ext}`).join(',');
}

// "1.5 MB", "820 KB", "12 B"
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / MB).toFixed(1).replace(/\.0$/, '')} MB`;
}

export interface UploadCandidate {
  name: string;
  size: number;
  type: string;
}

// The first problem with a file for this kind of item, or null when it can be uploaded
export function validateUploadFile(file: UploadCandidate, kind: UploadKind): string | null {
  const rule = UPLOAD_RULES[kind];
  const name = file.name.trim();
  if (!name) return 'The file needs a name';
  if (name.length > MAX_UPLOAD_FILE_NAME_LENGTH) return `File name must be ${MAX_UPLOAD_FILE_NAME_LENGTH} characters or less`;

  const extension = getFileExtension(name);
  const extensionRule = rule.extensions[extension];
  if (!extensionRule) {
    const allowed = getAllowedExtensions(kind).map((ext) => `.${ext}`).join(', ');
    return `${rule.label}s must be one of: ${allowed}`;
  }

  const mimeType = file.type.trim().toLowerCase();
  if (!UNKNOWN_MIME_TYPES.has(mimeType) && !extensionRule.accepted.includes(mimeType)) {
    return `This doesn't look like a .${extension} file`;
  }

  if (file.size <= 0) return 'The file is empty';
  if (file.size > rule.maxSize) return `${rule.label}s can be up to ${formatFileSize(rule.maxSize)}`;
  return null;
}

// The MIME type a stored file is served as, from its extension (never from the client)
export function getStoredMimeType(fileName: string): string {
  const extension = getFileExtension(fileName);
  for (const kind of UPLOAD_KINDS) {
    const rule = UPLOAD_RULES[kind].extensions[extension];
    if (rule) return rule.mimeType;
  }
  return 'application/octet-stream';
}

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((byte, i) => bytes[offset + i] === byte);

// Checks the first bytes of an image against its extension, so a renamed file
// (e.g. an HTML page called photo.png) is rejected. Other files are text or PDF.
export function matchesFileSignature(fileName: string, bytes: Uint8Array): boolean {
  switch (getFileExtension(fileName)) {
    case 'png':
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'jpg':
    case 'jpeg':
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case 'gif':
      return startsWith(bytes, [0x47, 0x49, 0x46, 0x38]);
    case 'webp':
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
    case 'pdf':
      return startsWith(bytes, [0x25, 0x50, 0x44, 0x46]);
    case 'svg': {
      const head = new TextDecoder().decode(bytes.subarray(0, 1024)).toLowerCase();
      return head.includes('<svg');
    }
    default:
      return true;
  }
}

// Storage keys: users/{userId}/{kind}/{id}-{safe name}, generated on the server
export function getStorageKeyPrefix(userId: string, kind: UploadKind): string {
  return `users/${userId}/${kind}/`;
}

// File name made safe for a storage key: ASCII letters, digits, dot, dash and underscore
export function toSafeKeyName(fileName: string): string {
  const extension = getFileExtension(fileName);
  const base = (extension ? fileName.slice(0, -(extension.length + 1)) : fileName)
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 80);
  return `${base || 'file'}${extension ? `.${extension}` : ''}`;
}

export function buildStorageKey(userId: string, kind: UploadKind, id: string, fileName: string): string {
  return `${getStorageKeyPrefix(userId, kind)}${id}-${toSafeKeyName(fileName)}`;
}

// Whether an item's fileUrl is a key of an uploaded file (older demo data holds placeholders)
export function isStorageKey(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.startsWith('users/') && !value.includes('..');
}

// Whether a storage key sits under this user's own folder (`users/{userId}/`)
export function isOwnStorageKey(value: string | null | undefined, userId: string): value is string {
  return isStorageKey(value) && userId.length > 0 && value.startsWith(`users/${userId}/`);
}

// Thumbnails: a small WebP stored next to each image, used by cards and the drawer
// preview so the full image is only fetched on download
export const THUMBNAIL_MAX_SIZE = 640;
export const THUMBNAIL_MIME_TYPE = 'image/webp';

export function getThumbnailKey(key: string): string {
  return `${key}.thumb.webp`;
}

// Content-Disposition header with an ASCII fallback and the UTF-8 name (RFC 6266 / 5987)
export function buildContentDisposition(fileName: string, disposition: 'inline' | 'attachment'): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

// Default item title from a file name: the name without its extension
export function titleFromFileName(fileName: string): string {
  const extension = getFileExtension(fileName);
  const base = extension ? fileName.slice(0, -(extension.length + 1)) : fileName;
  return base.trim() || fileName.trim();
}
