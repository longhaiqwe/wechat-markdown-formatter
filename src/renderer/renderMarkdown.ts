import DOMPurify from 'dompurify';
import { marked } from 'marked';
import type { Theme } from '../theme/types';

type StyleMap = Record<string, number | string>;
type CalloutTone = 'note' | 'tip' | 'warning';
type RenderMarkdownOptions = {
  resolveImageSrc?: (src: string) => string | undefined;
};

const calloutLabels: Record<CalloutTone, string> = {
  note: '提示',
  tip: '技巧',
  warning: '注意',
};

marked.setOptions({
  gfm: true,
  breaks: true,
});

function toKebabCase(value: string): string {
  return value.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

const unitlessStyles = new Set(['fontWeight', 'lineHeight', 'opacity', 'zIndex']);

function toStyleString(style: StyleMap): string {
  return Object.entries(style)
    .map(([key, value]) => {
      if (typeof value === 'number' && !unitlessStyles.has(key)) {
        return `${toKebabCase(key)}:${value}px`;
      }

      return `${toKebabCase(key)}:${value}`;
    })
    .join(';');
}

function normalizeCalloutTone(value: string): CalloutTone {
  if (value === 'tip' || value === 'success') {
    return 'tip';
  }

  if (value === 'warning' || value === 'caution' || value === 'danger') {
    return 'warning';
  }

  return 'note';
}

function renderInlineMarkdown(markdown: string): string {
  return marked.parseInline(markdown) as string;
}

function getFilenameStem(path: string): string {
  const basename = path.split('/').pop() ?? path;
  return basename.replace(/\.[a-z0-9]+$/i, '') || basename;
}

function isImagePath(path: string): boolean {
  return /\.(avif|gif|jpe?g|png|svg|webp)$/i.test(path);
}

function preprocessObsidianImages(markdown: string): string {
  return markdown.replace(/!\[\[([^[\]]+)\]\]/g, (fullMatch, innerValue: string) => {
    const [rawPath, rawLabel = ''] = innerValue.split('|');
    const assetPath = rawPath.trim();

    if (!assetPath || !isImagePath(assetPath)) {
      return fullMatch;
    }

    const label = rawLabel.trim();
    const isSizeHint = /^\d+(x\d+)?$/i.test(label);
    const altText = !label || isSizeHint ? getFilenameStem(assetPath) : label;

    return `![${altText}](${assetPath})`;
  });
}

function preprocessCallouts(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const transformed: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = line.match(/^>\s*\[!([A-Z]+)\]\s*(.*)$/i);

    if (!match) {
      transformed.push(line);
      continue;
    }

    const tone = normalizeCalloutTone(match[1].toLowerCase());
    const title = match[2].trim() || calloutLabels[tone];
    const bodyLines: string[] = [];

    while (index + 1 < lines.length) {
      const nextLine = lines[index + 1];

      if (/^>\s?/.test(nextLine)) {
        bodyLines.push(nextLine.replace(/^>\s?/, ''));
        index += 1;
        continue;
      }

      if (nextLine.trim() === '') {
        const futureLine = lines[index + 2];

        if (futureLine && /^>\s?/.test(futureLine)) {
          bodyLines.push('');
          index += 1;
          continue;
        }
      }

      break;
    }

    const bodyMarkdown = bodyLines.join('\n').trim();
    const bodyHtml = bodyMarkdown ? (marked.parse(bodyMarkdown) as string) : '';
    const titleHtml = renderInlineMarkdown(title);

    transformed.push(
      `<div data-callout="${tone}"><div data-callout-title="true">${titleHtml}</div><div data-callout-body="true">${bodyHtml}</div></div>`,
    );
  }

  return transformed.join('\n');
}

function styleCallout(element: HTMLElement, theme: Theme): void {
  const tone = normalizeCalloutTone(element.dataset.callout ?? 'note');
  const palette =
    tone === 'tip'
      ? {
          background: theme.colors.calloutTipBackground,
          border: theme.colors.calloutTipBorder,
        }
      : tone === 'warning'
        ? {
            background: theme.colors.calloutWarningBackground,
            border: theme.colors.calloutWarningBorder,
          }
        : {
            background: theme.colors.calloutNoteBackground,
            border: theme.colors.calloutNoteBorder,
          };

  element.setAttribute(
    'style',
    toStyleString({
      margin: '24px 0',
      padding: '20px 24px',
      border: `1px solid ${theme.colors.quoteOutline}`,
      borderLeft: `3px solid ${palette.border}`,
      borderRadius: '8px',
      background: palette.background,
      color: theme.colors.mutedText,
      fontSize: theme.typography.bodyFontSize - 1,
      lineHeight: 1.75,
    }),
  );
}

function isLocalLikeImage(src: string): boolean {
  return !/^(https?:)?\/\//i.test(src) && !/^(blob|data):/i.test(src);
}

function isStandaloneImageParagraph(element: HTMLElement): boolean {
  if (element.tagName.toLowerCase() !== 'p') {
    return false;
  }

  const meaningfulNodes = Array.from(element.childNodes).filter((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent ?? '').trim().length > 0;
    }

    return true;
  });
  const onlyChild = meaningfulNodes[0];

  return meaningfulNodes.length === 1 && onlyChild instanceof HTMLElement && onlyChild.tagName.toLowerCase() === 'img';
}

function styleMissingImage(element: HTMLElement, src: string, theme: Theme): void {
  const placeholder = element.ownerDocument.createElement('div');
  const isStandaloneImage = element.parentElement ? isStandaloneImageParagraph(element.parentElement) : false;
  placeholder.textContent = `未导入图片：${src}`;
  placeholder.setAttribute('data-missing-image', src);
  placeholder.setAttribute(
    'style',
    toStyleString({
      margin: isStandaloneImage ? 0 : `${theme.typography.paragraphSpacing}px 0`,
      padding: '18px 20px',
      border: `1px dashed ${theme.colors.quoteBorder}`,
      borderRadius: theme.media.imageRadius,
      background: theme.colors.quoteBackground,
      color: theme.colors.mutedText,
      fontSize: 15,
      lineHeight: 1.7,
      textAlign: 'center',
    }),
  );
  element.replaceWith(placeholder);
}

function styleImage(element: HTMLElement, theme: Theme, options: RenderMarkdownOptions): boolean {
  const currentSrc = element.getAttribute('src')?.trim();

  if (!currentSrc) {
    return true;
  }

  const resolvedSrc = options.resolveImageSrc?.(currentSrc);

  if (resolvedSrc) {
    element.setAttribute('src', resolvedSrc);
    element.setAttribute('data-original-src', currentSrc);
  } else if (isLocalLikeImage(currentSrc)) {
    styleMissingImage(element, currentSrc, theme);
    return false;
  }

  element.setAttribute(
    'style',
    toStyleString({
      display: 'block',
      maxWidth: '100%',
      height: 'auto',
      margin: '0 auto',
      borderRadius: theme.media.imageRadius,
    }),
  );

  return true;
}

function renderLinkAsVisibleUrl(element: HTMLElement, theme: Theme): void {
  const href = element.getAttribute('href')?.trim();
  const label = (element.textContent ?? '').trim();

  if (!href) {
    element.replaceWith(element.ownerDocument.createTextNode(label));
    return;
  }

  const url = element.ownerDocument.createElement('span');
  url.textContent = href;
  url.setAttribute(
    'style',
    toStyleString({
      color: theme.colors.inlineCodeText,
      borderBottom: `1px dashed ${theme.colors.accent}`,
      wordBreak: 'break-all',
    }),
  );

  if (!label || label === href) {
    element.replaceWith(url);
    return;
  }

  element.replaceWith(element.ownerDocument.createTextNode(`${label}（`), url, element.ownerDocument.createTextNode('）'));
}

function styleElement(element: HTMLElement, theme: Theme, options: RenderMarkdownOptions): void {
  if (element.dataset.callout) {
    styleCallout(element, theme);
    return;
  }

  if (element.dataset.calloutTitle === 'true') {
    element.setAttribute(
      'style',
      toStyleString({
        marginBottom: 10,
        fontFamily: theme.typography.headingFontFamily,
        fontSize: 14,
        letterSpacing: 0,
        fontWeight: 700,
        color: theme.colors.headingPrimary,
      }),
    );
    return;
  }

  if (element.dataset.calloutBody === 'true') {
    element.setAttribute(
      'style',
      toStyleString({
        color: theme.colors.text,
      }),
    );
    return;
  }

  switch (element.tagName.toLowerCase()) {
    case 'h1':
      element.setAttribute(
        'style',
        toStyleString({
          margin: '0 0 16px',
          fontFamily: theme.typography.titleFontFamily,
          fontSize: 32,
          lineHeight: 1.25,
          fontWeight: 700,
          letterSpacing: 0,
          color: theme.colors.headingPrimary,
        }),
      );
      break;
    case 'h2':
      element.setAttribute(
        'style',
        toStyleString({
          margin: '48px 0 20px',
          paddingBottom: 10,
          borderBottom: `1px solid ${theme.colors.divider}`,
          fontFamily: theme.typography.headingFontFamily,
          fontSize: 24,
          lineHeight: 1.35,
          fontWeight: 700,
          letterSpacing: 0,
          color: theme.colors.text,
        }),
      );
      break;
    case 'h3':
      element.setAttribute(
        'style',
        toStyleString({
          margin: '36px 0 14px',
          fontFamily: theme.typography.headingFontFamily,
          fontSize: 20,
          lineHeight: 1.4,
          fontWeight: 600,
          letterSpacing: 0,
          color: theme.colors.text,
        }),
      );
      break;
    case 'h4':
      element.setAttribute(
        'style',
        toStyleString({
          margin: '28px 0 10px',
          color: theme.colors.text,
          fontSize: 17,
          lineHeight: 1.45,
          fontWeight: 600,
          letterSpacing: 0,
        }),
      );
      break;
    case 'h5':
    case 'h6':
      element.setAttribute(
        'style',
        toStyleString({
          margin: '24px 0 10px',
          color: theme.colors.mutedText,
          fontSize: 15,
          lineHeight: 1.45,
          fontWeight: 600,
          letterSpacing: 0,
        }),
      );
      break;
    case 'p':
      if (element.parentElement?.tagName.toLowerCase() === 'blockquote') {
        element.setAttribute(
          'style',
          toStyleString({
            margin: 0,
            color: theme.colors.mutedText,
            fontSize: theme.typography.bodyFontSize - 1,
            lineHeight: 1.75,
          }),
        );
        break;
      }

      if (isStandaloneImageParagraph(element)) {
        element.setAttribute(
          'style',
          toStyleString({
            margin: '22px 0 14px',
            lineHeight: 0,
          }),
        );
        break;
      }

      element.setAttribute(
        'style',
        toStyleString({
          margin: `0 0 ${theme.typography.paragraphSpacing}px`,
          color: theme.colors.text,
          fontSize: theme.typography.bodyFontSize,
          lineHeight: theme.typography.lineHeight,
        }),
      );
      break;
    case 'ul':
    case 'ol':
      element.setAttribute(
        'style',
        toStyleString({
          margin: `16px 0 ${theme.typography.paragraphSpacing}px`,
          paddingLeft: 28,
          color: theme.colors.text,
          fontSize: theme.typography.bodyFontSize,
          lineHeight: 1.8,
        }),
      );
      break;
    case 'li':
      element.setAttribute(
        'style',
        toStyleString({
          marginBottom: 6,
        }),
      );
      break;
    case 'blockquote':
      element.setAttribute(
        'style',
        toStyleString({
          margin: '24px 0',
          padding: '20px 24px',
          border: `1px solid ${theme.colors.quoteOutline}`,
          borderLeft: `3px solid ${theme.colors.quoteBorder}`,
          borderRadius: '8px',
          background: theme.colors.quoteBackground,
          color: theme.colors.mutedText,
          fontSize: theme.typography.bodyFontSize - 1,
          lineHeight: 1.75,
        }),
      );
      break;
    case 'a':
      renderLinkAsVisibleUrl(element, theme);
      break;
    case 'strong':
      element.setAttribute(
        'style',
        toStyleString({
          color: theme.colors.headingPrimary,
          fontWeight: 700,
        }),
      );
      break;
    case 'em':
      element.setAttribute(
        'style',
        toStyleString({
          color: theme.colors.text,
        }),
      );
      break;
    case 'mark':
      element.setAttribute(
        'style',
        toStyleString({
          padding: '0 0.2em',
          borderRadius: '3px',
          background: 'rgba(196, 160, 106, 0.18)',
          color: theme.colors.headingPrimary,
        }),
      );
      break;
    case 'del':
      element.setAttribute(
        'style',
        toStyleString({
          color: theme.colors.dimText,
        }),
      );
      break;
    case 'pre':
      element.setAttribute(
        'style',
        toStyleString({
          overflowX: 'auto',
          margin: '24px 0',
          padding: '20px',
          border: `1px solid ${theme.colors.border}`,
          borderRadius: '8px',
          background: theme.colors.codeBackground,
          color: theme.colors.codeText,
          fontFamily: theme.typography.codeFontFamily,
          fontSize: 14,
          lineHeight: 1.65,
        }),
      );
      break;
    case 'code':
      if (element.parentElement?.tagName.toLowerCase() !== 'pre') {
        element.setAttribute(
          'style',
          toStyleString({
            padding: '2px 6px',
            border: `1px solid ${theme.colors.codeBorder}`,
            borderRadius: '4px',
            background: theme.colors.inlineCodeBackground,
            color: theme.colors.inlineCodeText,
            fontFamily: theme.typography.codeFontFamily,
            fontSize: 15,
          }),
        );
      }
      break;
    case 'img':
      styleImage(element, theme, options);
      break;
    case 'hr':
      element.setAttribute(
        'style',
        toStyleString({
          width: 80,
          height: 2,
          margin: '40px auto',
          border: 0,
          borderRadius: 1,
          background: theme.colors.accent,
          opacity: 0.5,
        }),
      );
      break;
    case 'table':
      element.setAttribute(
        'style',
        toStyleString({
          width: '100%',
          margin: '24px 0',
          borderCollapse: 'collapse',
          color: theme.colors.text,
          fontSize: 15,
          lineHeight: 1.6,
        }),
      );
      break;
    case 'th':
      element.setAttribute(
        'style',
        toStyleString({
          padding: '10px 14px',
          border: `1px solid ${theme.colors.border}`,
          background: theme.colors.inlineCodeBackground,
          color: theme.colors.text,
          fontWeight: 600,
          textAlign: 'left',
        }),
      );
      break;
    case 'td':
      element.setAttribute(
        'style',
        toStyleString({
          padding: '9px 14px',
          border: `1px solid ${theme.colors.border}`,
          color: theme.colors.text,
        }),
      );
      break;
    default:
      break;
  }
}

function styleTree(article: HTMLElement, theme: Theme, options: RenderMarkdownOptions): void {
  article.setAttribute(
    'style',
    toStyleString({
      boxSizing: 'border-box',
      width: '100%',
      maxWidth: theme.typography.contentWidth,
      margin: '0 auto',
      padding: '12px 16px 20px',
      background: theme.colors.cardBackground,
      color: theme.colors.text,
      fontFamily: theme.typography.bodyFontFamily,
      fontSize: theme.typography.bodyFontSize,
      lineHeight: theme.typography.lineHeight,
    }),
  );

  article.querySelectorAll('*').forEach((node) => {
    if (node instanceof HTMLElement) {
      styleElement(node, theme, options);
    }
  });
}

export function renderMarkdown(markdown: string, theme: Theme, options: RenderMarkdownOptions = {}): string {
  const preparedMarkdown = preprocessCallouts(preprocessObsidianImages(markdown));
  const rawHtml = marked.parse(preparedMarkdown) as string;
  const safeHtml = DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
  });
  const parser = new DOMParser();
  const document = parser.parseFromString(`<article data-theme="${theme.id}">${safeHtml}</article>`, 'text/html');
  const article = document.body.firstElementChild;

  if (!(article instanceof HTMLElement)) {
    return '';
  }

  styleTree(article, theme, options);
  return article.outerHTML;
}
