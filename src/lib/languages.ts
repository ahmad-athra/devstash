// Languages an item can be tagged with. Values are stored in Item.language and
// match the Prism grammar ids (or aliases) used by syntaxHighlighter.ts.

export interface LanguageOption {
  value: string;
  label: string;
}

export const SNIPPET_LANGUAGES: readonly LanguageOption[] = [
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'tsx', label: 'TSX' },
  { value: 'jsx', label: 'JSX' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'sql', label: 'SQL' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'bash', label: 'Bash' },
  { value: 'shell', label: 'Shell' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'plaintext', label: 'Plain text' },
];

export const COMMAND_LANGUAGES: readonly LanguageOption[] = [
  { value: 'bash', label: 'Bash' },
  { value: 'shell', label: 'Shell' },
  { value: 'zsh', label: 'Zsh' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'cmd', label: 'CMD' },
  { value: 'fish', label: 'Fish' },
  { value: 'plaintext', label: 'Plain text' },
];

const LANGUAGES_BY_TYPE: Record<string, readonly LanguageOption[]> = {
  snippet: SNIPPET_LANGUAGES,
  command: COMMAND_LANGUAGES,
};

const ALL_LANGUAGES = new Map(
  [...SNIPPET_LANGUAGES, ...COMMAND_LANGUAGES].map((option) => [option.value, option.label]),
);

// Options for an item type's language dropdown; empty when the type has no language
export function getLanguageOptions(typeName: string): readonly LanguageOption[] {
  return LANGUAGES_BY_TYPE[typeName.toLowerCase()] ?? [];
}

// Supported for this type, or for any type when no type is given
export function isSupportedLanguage(value: string, typeName?: string): boolean {
  if (typeName === undefined) return ALL_LANGUAGES.has(value);
  return getLanguageOptions(typeName).some((option) => option.value === value);
}

// Display label for a stored value; unknown (legacy free-text) values are shown as stored
export function getLanguageLabel(value: string): string {
  return ALL_LANGUAGES.get(value.toLowerCase()) ?? value;
}
