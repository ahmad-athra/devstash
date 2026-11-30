import { describe, it, expect } from 'vitest';
import { createLocalItemId, isLocalItemId, LOCAL_ITEM_ID_PREFIX } from './item-ids';

describe('createLocalItemId', () => {
  it('creates ids with the local prefix', () => {
    expect(createLocalItemId().startsWith(LOCAL_ITEM_ID_PREFIX)).toBe(true);
  });

  it('creates a different id each time', () => {
    expect(createLocalItemId()).not.toBe(createLocalItemId());
  });
});

describe('isLocalItemId', () => {
  it('is true for ids made by createLocalItemId', () => {
    expect(isLocalItemId(createLocalItemId())).toBe(true);
  });

  it('is false for database ids, including seeded "item-N" ids and cuids', () => {
    expect(isLocalItemId('item-18')).toBe(false);
    expect(isLocalItemId('cmabc123xyz0000abcd1234')).toBe(false);
  });

  it('only matches the prefix at the start', () => {
    expect(isLocalItemId('item-local-1')).toBe(false);
  });
});
