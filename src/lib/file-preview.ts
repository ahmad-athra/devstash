import { getFileExtension, getStoredMimeType } from '@/lib/file-upload';

// How an uploaded file can be previewed:
// - pdf: opened in a new tab by the browser's PDF viewer (served inline, still sandboxed)
// - markdown / code / table: fetched as text and shown in the in-app fullscreen view
export type FilePreview =
  | { kind: 'pdf' }
  | { kind: 'markdown' }
  | { kind: 'table' }
  | { kind: 'code'; language: string };

// Text files larger than this aren't rendered in the app (Download or open in a new tab instead)
export const FILE_PREVIEW_MAX_BYTES = 1024 * 1024;

// Rows of a CSV shown in the table preview
export const CSV_PREVIEW_MAX_ROWS = 500;

// Extension -> Monaco language id for the code preview (Monaco has no TOML; INI is close)
const CODE_PREVIEW_LANGUAGES: Record<string, string> = {
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  xml: 'xml',
  toml: 'ini',
  ini: 'ini',
  txt: 'plaintext',
};

export function getFilePreview(fileName: string | null | undefined): FilePreview | null {
  const extension = getFileExtension(fileName ?? '');
  if (extension === 'pdf') return { kind: 'pdf' };
  if (extension === 'md') return { kind: 'markdown' };
  if (extension === 'csv') return { kind: 'table' };
  const language = CODE_PREVIEW_LANGUAGES[extension];
  return language ? { kind: 'code', language } : null;
}

// Whether a file of this size can be rendered in the app (unknown sizes are tried)
export function isPreviewableSize(fileSize: number | null | undefined): boolean {
  return !fileSize || fileSize <= FILE_PREVIEW_MAX_BYTES;
}

export interface FileResponseOptions {
  download: boolean;
  preview: boolean;
}

// Disposition and type for the download proxy (GET /api/items/[id]/file).
// Images are shown inline unless downloaded. `preview` shows a PDF in the browser's viewer
// and any other previewable file as plain text, so the browser never renders it as markup.
// Everything else is saved as an attachment.
export function getFileResponseMode(
  typeName: string,
  fileName: string,
  { download, preview }: FileResponseOptions,
): { inline: boolean; contentType: string } {
  const storedType = getStoredMimeType(fileName);
  if (download) return { inline: false, contentType: storedType };
  if (typeName === 'image') return { inline: true, contentType: storedType };

  const filePreview = preview ? getFilePreview(fileName) : null;
  if (!filePreview) return { inline: false, contentType: storedType };
  if (filePreview.kind === 'pdf') return { inline: true, contentType: storedType };
  return { inline: true, contentType: 'text/plain; charset=utf-8' };
}

export interface ParsedCsv {
  rows: string[][];
  /** More rows exist than were returned */
  truncated: boolean;
}

// RFC 4180 CSV: comma separated, double-quoted fields may hold commas, quotes ("") and
// line breaks. Accepts \n and \r\n line endings and ignores a trailing line break.
export function parseCsv(text: string, maxRows: number = CSV_PREVIEW_MAX_ROWS): ParsedCsv {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  const endRow = () => {
    row.push(field);
    rows.push(row);
    row = [];
    field = '';
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      endRow();
      if (rows.length > maxRows) return { rows: rows.slice(0, maxRows), truncated: true };
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length > 0) endRow();
  return rows.length > maxRows ? { rows: rows.slice(0, maxRows), truncated: true } : { rows, truncated: false };
}
