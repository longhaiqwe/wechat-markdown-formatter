import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copyRichHtml } from './copyRichHtml';

class MockClipboardItem {
  items: Record<string, Blob>;

  constructor(items: Record<string, Blob>) {
    this.items = items;
  }
}

describe('copyRichHtml', () => {
  const originalClipboardItem = globalThis.ClipboardItem;
  const originalClipboard = navigator.clipboard;

  beforeEach(() => {
    Object.defineProperty(globalThis, 'ClipboardItem', {
      configurable: true,
      writable: true,
      value: MockClipboardItem,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'ClipboardItem', {
      configurable: true,
      writable: true,
      value: originalClipboardItem,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: originalClipboard,
    });
  });

  it('writes html and plain text to the clipboard when rich clipboard is available', async () => {
    const write = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        write,
      },
    });

    await copyRichHtml('<p><strong>你好</strong>世界</p>');

    expect(write).toHaveBeenCalledTimes(1);
    const [items] = write.mock.calls[0] as [MockClipboardItem[]];
    expect(items).toHaveLength(1);
    expect(items[0]).toBeInstanceOf(MockClipboardItem);
    expect(items[0].items['text/html']).toBeInstanceOf(Blob);
    expect(items[0].items['text/plain']).toBeInstanceOf(Blob);
    expect(items[0].items['text/html'].size).toBeGreaterThan(0);
    expect(items[0].items['text/plain'].size).toBeGreaterThan(0);
    expect(Object.keys(items[0].items)).toEqual(['text/html', 'text/plain']);
  });

  it('falls back to plain text clipboard writing when rich html clipboard is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(globalThis, 'ClipboardItem', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText,
      },
    });

    await copyRichHtml('<p>正文</p>');

    expect(writeText).toHaveBeenCalledWith('正文');
  });
});
