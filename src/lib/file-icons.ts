import { getFileExtension } from '@/lib/file-upload';

// Lucide icon name per file extension, for file lists (rendered with DynamicIcon).
// Unknown or missing extensions get a plain file.
const FILE_ICONS: Record<string, string> = {
  pdf: 'FileText',
  txt: 'FileText',
  md: 'FileText',
  json: 'FileBraces',
  xml: 'FileCode',
  yaml: 'FileCog',
  yml: 'FileCog',
  toml: 'FileCog',
  ini: 'FileCog',
  csv: 'FileSpreadsheet',
  png: 'FileImage',
  jpg: 'FileImage',
  jpeg: 'FileImage',
  gif: 'FileImage',
  webp: 'FileImage',
  svg: 'FileImage',
};

export const DEFAULT_FILE_ICON = 'File';

export function getFileIconName(fileName: string | undefined): string {
  return FILE_ICONS[getFileExtension(fileName ?? '')] ?? DEFAULT_FILE_ICON;
}
