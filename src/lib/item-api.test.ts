import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchItemDetail, getItemFileUrl } from './item-api';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchItemDetail', () => {
  it('requests the item by encoded id and returns the parsed item', async () => {
    const item = { id: 'item 1', title: 'Hook' };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(item));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchItemDetail('item 1')).resolves.toEqual(item);
    expect(fetchMock).toHaveBeenCalledWith('/api/items/item%201', { signal: undefined });
  });

  it('passes the abort signal through', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'x' }));
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();

    await fetchItemDetail('x', controller.signal);
    expect(fetchMock).toHaveBeenCalledWith('/api/items/x', { signal: controller.signal });
  });

  it('throws the API error message on a failed response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'Item not found' }, 404)));
    await expect(fetchItemDetail('missing')).rejects.toThrow('Item not found');
  });

  it('falls back to the status code when the error body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('oops', { status: 500 })));
    await expect(fetchItemDetail('x')).rejects.toThrow('Request failed (500)');
  });

  it('propagates network errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(fetchItemDetail('x')).rejects.toThrow('Failed to fetch');
  });
});

describe('getItemFileUrl', () => {
  it('encodes the id', () => {
    expect(getItemFileUrl('a b/c')).toBe('/api/items/a%20b%2Fc/file');
  });

  it('adds ?download=1 only when asked', () => {
    expect(getItemFileUrl('x', { download: true })).toBe('/api/items/x/file?download=1');
    expect(getItemFileUrl('x', { download: false })).toBe('/api/items/x/file');
  });

  it('adds ?variant=thumb for thumbnails and lets download win', () => {
    expect(getItemFileUrl('x', { thumbnail: true })).toBe('/api/items/x/file?variant=thumb');
    expect(getItemFileUrl('x', { thumbnail: true, download: true })).toBe('/api/items/x/file?download=1');
  });

  it('adds ?preview=1 for previews, but download and thumbnail win', () => {
    expect(getItemFileUrl('x', { preview: true })).toBe('/api/items/x/file?preview=1');
    expect(getItemFileUrl('x', { preview: true, download: true })).toBe('/api/items/x/file?download=1');
    expect(getItemFileUrl('x', { preview: true, thumbnail: true })).toBe('/api/items/x/file?variant=thumb');
  });
});
