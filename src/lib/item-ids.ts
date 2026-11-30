// Items created in the browser aren't saved to the database yet, so they get a
// prefixed client-side id. Seeded / database ids never use this prefix.
export const LOCAL_ITEM_ID_PREFIX = 'local-';

export function createLocalItemId(): string {
  return `${LOCAL_ITEM_ID_PREFIX}${crypto.randomUUID()}`;
}

// True for items that only exist in client state (nothing to fetch from the API)
export function isLocalItemId(id: string): boolean {
  return id.startsWith(LOCAL_ITEM_ID_PREFIX);
}
