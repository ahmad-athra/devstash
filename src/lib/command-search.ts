export interface SearchableItem {
  title: string;
  type: string;
  tags: string[];
  content: string;
}

// Lowercase words of a query, e.g. "  Docker   PRUNE " -> ["docker", "prune"]
export function tokenize(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

// Relevance of one item for the query tokens, or 0 when any token doesn't match anywhere.
// Title prefix > title > tag > type > content.
export function scoreItem(item: SearchableItem, tokens: string[]): number {
  if (tokens.length === 0) return 1;
  const title = item.title.toLowerCase();
  const tags = item.tags.map((t) => t.toLowerCase());
  const type = item.type.toLowerCase();
  const content = item.content.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (title.split(/\s+/).some((word) => word.startsWith(token))) score += 4;
    else if (title.includes(token)) score += 3;
    else if (tags.some((tag) => tag.includes(token))) score += 2;
    else if (type.includes(token)) score += 1.5;
    else if (content.includes(token)) score += 1;
    else return 0;
  }
  return score;
}

// Items matching every query word (and the optional type), best matches first.
// Ties keep the original order so results don't jump around while typing.
export function searchItems<T extends SearchableItem>(items: T[], query: string, type?: string | null): T[] {
  const tokens = tokenize(query);
  return items
    .filter((item) => !type || item.type === type)
    .map((item, index) => ({ item, index, score: scoreItem(item, tokens) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((r) => r.item);
}
