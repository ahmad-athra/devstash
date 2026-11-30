import { describe, it, expect } from 'vitest';
import { tokenize, scoreItem, searchItems, SearchableItem } from './command-search';

const item = (title: string, type: string, tags: string[] = [], content = ''): SearchableItem => ({
  title,
  type,
  tags,
  content,
});

const ITEMS = [
  item('Docker cleanup', 'command', ['docker', 'devops'], 'docker system prune -a'),
  item('useLocalStorage hook', 'snippet', ['react', 'hooks'], 'export function useLocalStorage() {}'),
  item('Code review prompt', 'prompt', ['ai'], 'Review this pull request for docker issues'),
  item('React docs', 'link', ['react', 'docs'], 'https://react.dev'),
];

describe('tokenize', () => {
  it('lowercases and splits on whitespace, dropping empties', () => {
    expect(tokenize('  Docker   PRUNE ')).toEqual(['docker', 'prune']);
    expect(tokenize('')).toEqual([]);
  });
});

describe('scoreItem', () => {
  it('matches everything for an empty query', () => {
    expect(scoreItem(ITEMS[0], [])).toBe(1);
  });

  it('ranks title prefix > title > tag > type > content', () => {
    const it1 = item('Docker cleanup', 'command', ['ops'], 'body');
    expect(scoreItem(it1, ['dock'])).toBe(4); // word prefix
    expect(scoreItem(it1, ['ocker'])).toBe(3); // inside title
    expect(scoreItem(it1, ['ops'])).toBe(2); // tag
    expect(scoreItem(it1, ['comm'])).toBe(1.5); // type
    expect(scoreItem(it1, ['body'])).toBe(1); // content
  });

  it('returns 0 when any token is missing', () => {
    expect(scoreItem(ITEMS[0], ['docker', 'kubernetes'])).toBe(0);
  });

  it('adds up scores across tokens', () => {
    expect(scoreItem(ITEMS[0], ['docker', 'devops'])).toBe(6);
  });
});

describe('searchItems', () => {
  it('returns all items in their original order for an empty query', () => {
    expect(searchItems(ITEMS, '')).toEqual(ITEMS);
  });

  it('puts title matches before content matches', () => {
    expect(searchItems(ITEMS, 'docker').map((i) => i.title)).toEqual(['Docker cleanup', 'Code review prompt']);
  });

  it('requires every word to match', () => {
    expect(searchItems(ITEMS, 'react hooks').map((i) => i.title)).toEqual(['useLocalStorage hook']);
  });

  it('is case-insensitive', () => {
    expect(searchItems(ITEMS, 'REACT')).toHaveLength(2);
  });

  it('filters by type', () => {
    expect(searchItems(ITEMS, '', 'link').map((i) => i.title)).toEqual(['React docs']);
    expect(searchItems(ITEMS, 'react', 'snippet').map((i) => i.title)).toEqual(['useLocalStorage hook']);
  });

  it('ignores a null type filter', () => {
    expect(searchItems(ITEMS, '', null)).toHaveLength(ITEMS.length);
  });

  it('ranks a title match above a tag match', () => {
    expect(searchItems(ITEMS, 'react').map((i) => i.title)).toEqual(['React docs', 'useLocalStorage hook']);
  });

  it('keeps the original order for equal scores', () => {
    const tied = [item('Alpha', 'note', ['shared']), item('Beta', 'note', ['shared']), item('Gamma', 'note', ['shared'])];
    expect(searchItems(tied, 'shared').map((i) => i.title)).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(searchItems(ITEMS, 'kubernetes')).toEqual([]);
  });
});
