import { describe, it, expect, vi, afterEach } from 'vitest';
import { copyTextWhenReady } from './clipboard';

class FakeClipboardItem {
  constructor(public items: Record<string, Promise<Blob>>) {}
}

const stubClipboard = (clipboard: Partial<Clipboard>, withClipboardItem = true) => {
  vi.stubGlobal('navigator', { clipboard });
  if (withClipboardItem) vi.stubGlobal('ClipboardItem', FakeClipboardItem);
  else vi.stubGlobal('ClipboardItem', undefined);
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('copyTextWhenReady', () => {
  it('writes a ClipboardItem whose blob resolves to the text', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn();
    stubClipboard({ write, writeText });

    await copyTextWhenReady(Promise.resolve('docker ps'));

    expect(write).toHaveBeenCalledTimes(1);
    const [[items]] = write.mock.calls as [[FakeClipboardItem[]]];
    const blob = await items[0].items['text/plain'];
    await expect(blob.text()).resolves.toBe('docker ps');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('falls back to writeText when ClipboardItem is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText }, false);

    await copyTextWhenReady(Promise.resolve('hello'));
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('falls back to writeText when clipboard.write rejects', async () => {
    const write = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ write, writeText });

    await copyTextWhenReady(Promise.resolve('hello'));
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('rejects with the load error when the text fails to load', async () => {
    const write = vi.fn().mockImplementation(async ([item]: FakeClipboardItem[]) => {
      await item.items['text/plain'];
    });
    const writeText = vi.fn();
    stubClipboard({ write, writeText });

    await expect(copyTextWhenReady(Promise.reject(new Error('Item not found')))).rejects.toThrow('Item not found');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('rejects when writeText fails in the fallback path', async () => {
    stubClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) }, false);
    await expect(copyTextWhenReady(Promise.resolve('x'))).rejects.toThrow('denied');
  });
});
