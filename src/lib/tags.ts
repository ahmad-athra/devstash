// Tag rules shared by the tags input (client) and the item schema (server)

export const MAX_TAG_LENGTH = 30;
export const MAX_TAGS = 20;

export const TAG_TOO_LONG_MESSAGE = `Tags can be at most ${MAX_TAG_LENGTH} characters`;
export const TOO_MANY_TAGS_MESSAGE = `An item can have at most ${MAX_TAGS} tags`;

// "react, hooks,, state " -> ["react", "hooks", "state"]
export function splitTagInput(input: string): string[] {
  return input
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

// Drops case-insensitive duplicates, keeping the first spelling
export function dedupeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  return tags.filter((tag) => {
    const key = tag.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export interface AddTagsResult {
  tags: string[];
  /** Existing tag a candidate duplicated (first one), so the UI can highlight it */
  duplicate?: string;
  /** Why some candidates were not added */
  error?: string;
}

// Adds typed or pasted tags to the current list, enforcing the tag rules
export function addTags(current: string[], candidates: string[]): AddTagsResult {
  const tags = [...current];
  let duplicate: string | undefined;
  let error: string | undefined;

  for (const raw of candidates) {
    const tag = raw.trim();
    if (!tag) continue;

    const existing = tags.find((t) => t.toLowerCase() === tag.toLowerCase());
    if (existing) {
      duplicate ??= existing;
      continue;
    }
    if (tag.length > MAX_TAG_LENGTH) {
      error ??= TAG_TOO_LONG_MESSAGE;
      continue;
    }
    if (tags.length >= MAX_TAGS) {
      error ??= TOO_MANY_TAGS_MESSAGE;
      continue;
    }
    tags.push(tag);
  }

  return { tags, duplicate, error };
}
