import { describe, it, expect } from 'vitest';
import { addTags, dedupeTags, splitTagInput, MAX_TAGS } from './tags';

describe('splitTagInput', () => {
  it('splits on commas, trims and drops empties', () => {
    expect(splitTagInput('react, hooks,, state ')).toEqual(['react', 'hooks', 'state']);
  });

  it('returns an empty array for blank input', () => {
    expect(splitTagInput('')).toEqual([]);
    expect(splitTagInput(' , ,')).toEqual([]);
  });
});

describe('dedupeTags', () => {
  it('drops case-insensitive duplicates, keeping the first spelling', () => {
    expect(dedupeTags(['React', 'hooks', 'react', 'HOOKS'])).toEqual(['React', 'hooks']);
  });
});

describe('addTags', () => {
  it('appends new trimmed tags', () => {
    expect(addTags(['a'], [' b ', 'c'])).toEqual({ tags: ['a', 'b', 'c'], duplicate: undefined, error: undefined });
  });

  it('ignores blank candidates', () => {
    expect(addTags(['a'], ['', '  ']).tags).toEqual(['a']);
  });

  it('reports the existing tag a candidate duplicates (case-insensitive)', () => {
    const result = addTags(['React'], ['react', 'hooks']);
    expect(result.tags).toEqual(['React', 'hooks']);
    expect(result.duplicate).toBe('React');
    expect(result.error).toBeUndefined();
  });

  it('dedupes within the candidates themselves', () => {
    expect(addTags([], ['a', 'A']).tags).toEqual(['a']);
  });

  it('rejects a tag over 30 characters but keeps adding the others', () => {
    const result = addTags([], ['x'.repeat(31), 'ok', 'y'.repeat(30)]);
    expect(result.tags).toEqual(['ok', 'y'.repeat(30)]);
    expect(result.error).toBe('Tags can be at most 30 characters');
  });

  it('stops at the tag limit', () => {
    const full = Array.from({ length: MAX_TAGS }, (_, i) => `t${i}`);
    const result = addTags(full, ['extra']);
    expect(result.tags).toEqual(full);
    expect(result.error).toBe('An item can have at most 20 tags');
  });

  it('does not mutate the current list', () => {
    const current = ['a'];
    addTags(current, ['b']);
    expect(current).toEqual(['a']);
  });
});
