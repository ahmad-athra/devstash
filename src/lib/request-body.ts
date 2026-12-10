// Limits for request bodies that are read into memory (e.g. multipart uploads).
// Next.js route handlers have no body size limit of their own, and `req.formData()`
// buffers the whole body, so a route checks the declared length first and then
// reads no more than that.

export type ContentLengthCheck =
  | { ok: true; length: number }
  | { ok: false; status: 411 | 413 };

// A valid Content-Length is a plain non-negative integer (RFC 9110). A missing,
// non-numeric or negative value (e.g. a chunked request) gets 411 Length Required;
// a length over `maxBytes` gets 413 Content Too Large.
export function checkContentLength(header: string | null, maxBytes: number): ContentLengthCheck {
  const value = header?.trim() ?? '';
  if (!/^\d+$/.test(value)) return { ok: false, status: 411 };

  const length = Number(value);
  if (!Number.isSafeInteger(length)) return { ok: false, status: 413 };
  if (length > maxBytes) return { ok: false, status: 413 };
  return { ok: true, length };
}

export class BodyTooLargeError extends Error {
  constructor() {
    super('Request body is too large');
    this.name = 'BodyTooLargeError';
  }
}

// Read a body stream into memory, stopping as soon as it passes `maxBytes`: the
// stream is cancelled and BodyTooLargeError is thrown. Pass the checked
// Content-Length as `maxBytes` so a body longer than its header is rejected too.
export async function readBodyWithLimit(
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!body) return new Uint8Array(0);

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new BodyTooLargeError();
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}
