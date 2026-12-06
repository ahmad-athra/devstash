import { describe, it, expect } from 'vitest';
import { DEFAULT_FILE_ICON, getFileIconName } from './file-icons';

describe('getFileIconName', () => {
  it.each([
    ['a.pdf', 'FileText'],
    ['a.txt', 'FileText'],
    ['a.md', 'FileText'],
    ['a.json', 'FileBraces'],
    ['a.xml', 'FileCode'],
    ['a.yaml', 'FileCog'],
    ['a.yml', 'FileCog'],
    ['a.toml', 'FileCog'],
    ['a.ini', 'FileCog'],
    ['a.csv', 'FileSpreadsheet'],
    ['a.png', 'FileImage'],
    ['a.jpg', 'FileImage'],
    ['a.jpeg', 'FileImage'],
    ['a.gif', 'FileImage'],
    ['a.webp', 'FileImage'],
    ['a.svg', 'FileImage'],
  ])('maps %s to %s', (name, icon) => {
    expect(getFileIconName(name)).toBe(icon);
  });

  it('is case-insensitive', () => {
    expect(getFileIconName('DATA.JSON')).toBe('FileBraces');
  });

  it('falls back to the default icon', () => {
    expect(DEFAULT_FILE_ICON).toBe('File');
    expect(getFileIconName('a.zip')).toBe(DEFAULT_FILE_ICON);
    expect(getFileIconName('README')).toBe(DEFAULT_FILE_ICON);
    expect(getFileIconName(undefined)).toBe(DEFAULT_FILE_ICON);
  });
});
