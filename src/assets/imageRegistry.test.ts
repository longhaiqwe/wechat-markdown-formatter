import { describe, expect, it } from 'vitest';
import { createImageRegistry, resolveImageSource } from './imageRegistry';

describe('imageRegistry', () => {
  it('resolves imported images by basename and relative path', () => {
    const file = new File(['image'], 'cover.png', { type: 'image/png' }) as File & {
      webkitRelativePath?: string;
    };
    file.webkitRelativePath = 'vault/assets/cover.png';

    const registry = createImageRegistry([file], () => 'blob:cover');

    expect(resolveImageSource('cover.png', registry)).toBe('blob:cover');
    expect(resolveImageSource('assets/cover.png', registry)).toBe('blob:cover');
  });
});
