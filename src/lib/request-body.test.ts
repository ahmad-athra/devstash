import { describe, expect, it, vi } from 'vitest';
import { BodyTooLargeError, checkContentLength, readBodyWithLimit } from './request-body';

const MAX = 100;

function streamOf(...chunks: number[]): { stream: ReadableStream<Uint8Array>; cancel: ReturnType<typeof vi.fn> } {
  const cancel = vi.fn();
  let index = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(new Uint8Array(chunks[index]).fill(index + 1));
      index += 1;
    },
    cancel,
  });
  return { stream, cancel };
}

describe('checkContentLength', () => {
  it('requires a length when the header is missing (e.g. chunked uploads)', () => {
    expect(checkContentLength(null, MAX)).toEqual({ ok: false, status: 411 });
    expect(checkContentLength('', MAX)).toEqual({ ok: false, status: 411 });
  });

  it('requires a length when the header is not a number', () => {
    expect(checkContentLength('abc', MAX)).toEqual({ ok: false, status: 411 });
    expect(checkContentLength('NaN', MAX)).toEqual({ ok: false, status: 411 });
    expect(checkContentLength('1.5', MAX)).toEqual({ ok: false, status: 411 });
    expect(checkContentLength('1e3', MAX)).toEqual({ ok: false, status: 411 });
  });

  it('requires a length when the header is negative', () => {
    expect(checkContentLength('-1', MAX)).toEqual({ ok: false, status: 411 });
  });

  it('rejects a length over the limit as too large', () => {
    expect(checkContentLength(String(MAX + 1), MAX)).toEqual({ ok: false, status: 413 });
    expect(checkContentLength('99999999999999999999999', MAX)).toEqual({ ok: false, status: 413 });
  });

  it('accepts lengths up to the limit', () => {
    expect(checkContentLength('0', MAX)).toEqual({ ok: true, length: 0 });
    expect(checkContentLength(' 42 ', MAX)).toEqual({ ok: true, length: 42 });
    expect(checkContentLength(String(MAX), MAX)).toEqual({ ok: true, length: MAX });
  });
});

describe('readBodyWithLimit', () => {
  it('returns every byte of a body within the limit', async () => {
    const { stream } = streamOf(30, 20);

    const bytes = await readBodyWithLimit(stream, 50);

    expect(bytes.byteLength).toBe(50);
    expect(bytes[0]).toBe(1);
    expect(bytes[49]).toBe(2);
  });

  it('rejects a body longer than its declared length and cancels the stream', async () => {
    const { stream, cancel } = streamOf(30, 30, 30, 30);

    await expect(readBodyWithLimit(stream, 50)).rejects.toBeInstanceOf(BodyTooLargeError);
    expect(cancel).toHaveBeenCalled();
  });

  it('returns an empty body when there is none', async () => {
    await expect(readBodyWithLimit(null, MAX)).resolves.toHaveLength(0);
  });

  it('can be parsed as form data afterwards', async () => {
    const form = new FormData();
    form.set('data', '{"title":"a"}');
    const request = new Request('http://localhost/', { method: 'POST', body: form });
    const contentType = request.headers.get('content-type') ?? '';

    const bytes = await readBodyWithLimit(request.body, 10_000);
    const parsed = await new Response(bytes, { headers: { 'content-type': contentType } }).formData();

    expect(parsed.get('data')).toBe('{"title":"a"}');
  });
});
