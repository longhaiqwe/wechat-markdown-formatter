import { describe, expect, it } from 'vitest';
import { baseTheme } from '../theme/presets';
import { renderMarkdown } from './renderMarkdown';

describe('renderMarkdown', () => {
  it('renders headings and paragraphs with inline styles', () => {
    const html = renderMarkdown('# Title\n\nBody text', baseTheme);

    expect(html).toContain('Title');
    expect(html).toContain('Body text');
    expect(html).toContain('font-size');
  });

  it('converts Obsidian callouts into styled panels', () => {
    const html = renderMarkdown('> [!NOTE] 提示\n> 内容', baseTheme);

    expect(html).toContain('data-callout="note"');
    expect(html).toContain('提示');
    expect(html).toContain('内容');
  });

  it('removes unsafe script tags', () => {
    const html = renderMarkdown('hello<script>alert(1)</script>', baseTheme);

    expect(html).not.toContain('<script');
    expect(html).toContain('hello');
  });

  it('supports Obsidian image embeds with local asset resolution', () => {
    const html = renderMarkdown('![[assets/cover.png|封面图]]', baseTheme, {
      resolveImageSrc: (src) => (src === 'assets/cover.png' ? 'blob:cover-image' : undefined),
    });

    expect(html).toContain('<img');
    expect(html).toContain('src="blob:cover-image"');
    expect(html).toContain('alt="封面图"');
  });

  it('keeps standalone image blocks close to following body text', () => {
    const html = renderMarkdown(['上一段', '', '![cover](https://example.com/cover.png)', '', '下一段'].join('\n'), baseTheme);
    const document = new DOMParser().parseFromString(html, 'text/html');
    const image = document.querySelector('img[alt="cover"]');
    const imageParagraph = image?.parentElement;

    expect(imageParagraph?.tagName.toLowerCase()).toBe('p');
    expect(imageParagraph?.getAttribute('style')).toContain('margin:22px 0 14px');
    expect(imageParagraph?.getAttribute('style')).toContain('line-height:0');
    expect(image?.getAttribute('style')).toContain('margin:0 auto');
  });

  it('removes extra paragraph margin inside blockquotes', () => {
    const html = renderMarkdown('> 工具：Google AI Studio', baseTheme);

    expect(html).toContain('<blockquote');
    expect(html).toMatch(/<p style="margin:0(?:px)?;/);
  });

  it('renders markdown links as visible text plus url for WeChat compatibility', () => {
    const html = renderMarkdown('[BabyReader](https://github.com/KingJing1/babyreader)', baseTheme);

    expect(html).toContain('BabyReader（<span style="color:#9b6235;border-bottom:1px dashed #c4a06a;word-break:break-all">https://github.com/KingJing1/babyreader</span>）');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('href=');
  });

  it('uses the BabyReader Light article shell', () => {
    const html = renderMarkdown('# Title\n\nBody text', baseTheme);

    expect(html).toContain('data-theme="babyreader-light"');
    expect(html).toContain('max-width:720px');
    expect(html).toContain('padding:12px 16px 20px');
    expect(html).toContain('background:#ffffff');
    expect(html).toContain('color:#3f3a35');
  });

  it('styles core reading elements with BabyReader Light rhythm', () => {
    const html = renderMarkdown('# Title\n\n## Section\n\nBody text', baseTheme);

    expect(html).toContain('font-family:&quot;Songti SC&quot;, &quot;Iowan Old Style&quot;, Georgia, serif');
    expect(html).toContain('font-size:32px');
    expect(html).toContain('margin:0 0 16px');
    expect(html).toContain('font-size:16px');
    expect(html).toContain('line-height:1.9');
    expect(html).toContain('margin:48px 0 20px');
    expect(html).toContain('border-bottom:1px solid rgba(196, 160, 106, 0.42)');
  });

  it('styles blocks, code, media, separators, and tables like BabyReader Light', () => {
    const html = renderMarkdown(
      [
        '> 引用',
        '',
        '`#c4a06a`',
        '',
        '```ts',
        'const x = 1;',
        '```',
        '',
        '![cover](https://example.com/cover.png)',
        '',
        '---',
        '',
        '| 层级 | 用途 |',
        '| --- | --- |',
        '| 白纸 | 正文 |',
      ].join('\n'),
      baseTheme,
    );

    expect(html).toContain('border:1px solid rgba(196, 160, 106, 0.58)');
    expect(html).toContain('border-left:3px solid #c4a06a');
    expect(html).toContain('background:#fcf8f2');
    expect(html).toContain('background:#f2ece4');
    expect(html).toContain('color:#9b6235');
    expect(html).toContain('background:#f6f1ea');
    expect(html).toContain('color:#4c565e');
    expect(html).toContain('border-radius:8px');
    expect(html).not.toContain('box-shadow:0 16px 40px');
    expect(html).toContain('width:80px');
    expect(html).toContain('height:2px');
    expect(html).toContain('background:#c4a06a');
    expect(html).toContain('<table style="');
    expect(html).toContain('border-collapse:collapse');
    expect(html).toContain('<th style="');
    expect(html).toContain('<td style="');
  });
});
