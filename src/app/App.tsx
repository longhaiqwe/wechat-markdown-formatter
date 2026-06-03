import { startTransition, useDeferredValue, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  createImageRegistry,
  mergeImageRegistries,
  resolveImageSource,
  revokeImageRegistry,
  type ImageRegistry,
} from '../assets/imageRegistry';
import { copyRichHtml } from '../clipboard/copyRichHtml';
import { sampleMarkdown } from '../content/sampleMarkdown';
import { renderMarkdown } from '../renderer/renderMarkdown';
import { baseTheme, themePresets } from '../theme/presets';
import type { Theme } from '../theme/types';
import { parseThemeJson } from '../theme/validation';

type Status = {
  tone: 'idle' | 'success' | 'error';
  message: string;
};

const idleStatus: Status = {
  tone: 'idle',
  message: 'BabyReader Light 已就绪。',
};

const fontSizeOptions = [
  { label: '小', value: 14, ariaLabel: '小号 14px' },
  { label: '标准', value: 16, ariaLabel: '标准字号 16px' },
  { label: '大', value: 18, ariaLabel: '大号 18px' },
];

const emptyImageRegistry: ImageRegistry = {
  entries: {},
  objectUrls: [],
};

function getParagraphSpacing(bodyFontSize: number): number {
  return bodyFontSize + 2;
}

function withArticleFontSize(theme: Theme, bodyFontSize: number): Theme {
  return {
    ...theme,
    typography: {
      ...theme.typography,
      bodyFontSize,
      paragraphSpacing: getParagraphSpacing(bodyFontSize),
    },
  };
}

async function readTextFile(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    try {
      return await file.text();
    } catch {
      // Fall through to FileReader for environments with partial File support.
    }
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('读取文件失败'));
    };

    reader.readAsText(file);
  });
}

function downloadTheme(theme: Theme): void {
  const blob = new Blob([JSON.stringify(theme, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${theme.id || 'custom-theme'}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function App() {
  const [markdown, setMarkdown] = useState(sampleMarkdown);
  const [theme, setTheme] = useState<Theme>(baseTheme);
  const [status, setStatus] = useState<Status>(idleStatus);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const markdownFileInputRef = useRef<HTMLInputElement>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const imageRegistryRef = useRef<ImageRegistry>(emptyImageRegistry);
  const deferredMarkdown = useDeferredValue(markdown);
  const [imageRegistry, setImageRegistry] = useState<ImageRegistry>(emptyImageRegistry);
  const previewHtml = deferredMarkdown.trim()
    ? renderMarkdown(deferredMarkdown, theme, {
        resolveImageSrc: (src) => resolveImageSource(src, imageRegistry),
      })
    : `<article style="box-sizing:border-box;max-width:${theme.typography.contentWidth}px;margin:0 auto;padding:12px 16px 20px;background:${theme.colors.cardBackground};color:${theme.colors.mutedText};font-family:${theme.typography.bodyFontFamily};font-size:${theme.typography.bodyFontSize}px;line-height:${theme.typography.lineHeight};text-align:center;">先粘贴一篇 Markdown 文章，再来挑主题和细节。</article>`;

  useEffect(() => {
    imageRegistryRef.current = imageRegistry;
  }, [imageRegistry]);

  useEffect(() => {
    return () => {
      revokeImageRegistry(imageRegistryRef.current);
    };
  }, []);

  const updateTheme = (updater: (current: Theme) => Theme) => {
    startTransition(() => {
      setTheme((current) => updater(current));
    });
  };

  const handleCopyHtml = async () => {
    try {
      await copyRichHtml(previewHtml);
      setStatus({
        tone: 'success',
        message: '排版结果已按富文本 HTML 复制，现在粘贴到公众号编辑器会直接带样式。',
      });
    } catch {
      setStatus({
        tone: 'error',
        message: '复制失败了。你可以先在预览区选中内容，手动复制作为临时方案。',
      });
    }
  };

  const handleImportTheme = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const nextTheme = parseThemeJson(await file.text());
      updateTheme(() => nextTheme);
      setStatus({
        tone: 'success',
        message: `已导入主题：${nextTheme.name}。`,
      });
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : '主题导入失败，请检查 JSON 内容。',
      });
    } finally {
      event.target.value = '';
    }
  };

  const handleImportMarkdown = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const content = await readTextFile(file);
      setMarkdown(content);
      setStatus({
        tone: 'success',
        message: `已导入 Markdown 源文件：${file.name}，可以继续排版和调整主题。`,
      });
    } catch {
      setStatus({
        tone: 'error',
        message: 'Markdown 文件读取失败，请检查文件编码或重新选择文件。',
      });
    } finally {
      event.target.value = '';
    }
  };

  const handleImportImages = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) {
      return;
    }

    const imported = createImageRegistry(files);
    const imageCount = imported.objectUrls.length;

    setImageRegistry((current) => mergeImageRegistries(current, imported));
    setStatus({
      tone: 'success',
      message: `已导入图片资源，可以预览本地 Markdown 图片了。当前新增 ${imageCount} 条图片映射。`,
    });
    event.target.value = '';
  };

  const imageMappingCount = Object.keys(imageRegistry.entries).length;
  const articleFontSize = theme.typography.bodyFontSize;

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="brand">
          <span className="brand__mark">B</span>
          <div className="brand__copy">
            <span>BabyReader Light / WeChat Ready</span>
            <h1>公众号排版器</h1>
          </div>
        </div>

        <div className={`status-chip status-chip--${status.tone}`} role="status">
          {status.message}
        </div>
      </header>

      <section className="theme-strip" aria-label="选择样式">
        <div className="theme-strip__label">
          <span>选择样式</span>
          <strong>{theme.name}</strong>
        </div>
        <div className="preset-rail">
          {themePresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-pill ${theme.id === preset.id ? 'preset-pill--active' : ''}`}
              onClick={() => updateTheme((current) => withArticleFontSize({ ...preset }, current.typography.bodyFontSize))}
              style={{
                background: preset.colors.cardBackground,
                borderColor: theme.id === preset.id ? preset.colors.accent : 'rgba(33, 28, 24, 0.12)',
              }}
            >
              <span>{preset.name}</span>
              <i style={{ background: preset.colors.accent }} />
            </button>
          ))}
        </div>
        <div className="type-scale-control" aria-label="字号设置">
          <span>字号</span>
          <div className="type-scale-control__buttons">
            {fontSizeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-label={option.ariaLabel}
                aria-pressed={articleFontSize === option.value}
                className={`type-scale-button ${articleFontSize === option.value ? 'type-scale-button--active' : ''}`}
                onClick={() => updateTheme((current) => withArticleFontSize(current, option.value))}
              >
                <span>{option.label}</span>
                <small>{option.value}</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="workspace" aria-label="Markdown 公众号排版工作台">
        <section className="panel panel--source">
          <div className="panel__header">
            <div>
              <span className="panel__eyebrow">源稿</span>
              <h2>Markdown 编辑器</h2>
            </div>
            <span className="panel__meta">
              {markdown.length} 字符 · {imageMappingCount} 张图片
            </span>
          </div>

          <div className="quick-actions" aria-label="编辑器快捷操作">
            <button className="button button--secondary" type="button" onClick={() => markdownFileInputRef.current?.click()}>
              上传 MD
            </button>
            <button className="button button--ghost" type="button" onClick={() => imageFileInputRef.current?.click()}>
              导入图片
            </button>
            <button className="button button--ghost" type="button" onClick={() => setMarkdown(sampleMarkdown)}>
              加载示例
            </button>
            <button className="button button--ghost" type="button" onClick={() => setMarkdown('')}>
              清空
            </button>
            <button className="button button--ghost" type="button" onClick={() => fileInputRef.current?.click()}>
              导入主题
            </button>
            <button className="button button--ghost" type="button" onClick={() => downloadTheme(theme)}>
              导出主题
            </button>
          </div>

          <label className="editor-label" htmlFor="markdown-editor">
            Markdown 编辑器
          </label>
          <textarea
            id="markdown-editor"
            className="editor"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            spellCheck={false}
          />

          <input
            ref={markdownFileInputRef}
            hidden
            aria-label="导入 Markdown 文件"
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            onChange={handleImportMarkdown}
          />
          <input
            ref={imageFileInputRef}
            hidden
            aria-label="导入图片文件"
            type="file"
            accept="image/*"
            multiple
            onChange={handleImportImages}
          />
          <input
            ref={fileInputRef}
            hidden
            aria-label="导入主题文件"
            type="file"
            accept=".json,application/json"
            onChange={handleImportTheme}
          />
        </section>

        <section className="panel panel--preview">
          <div className="panel__header preview-header">
            <div>
              <span className="panel__eyebrow">实时预览</span>
              <h2>公众号阅读视图</h2>
            </div>
            <div className="preview-header__side">
              <span className="panel__meta">内联 HTML 与预览同源</span>
              <div className="copy-actions" aria-label="复制操作">
                <button className="button button--primary" type="button" aria-label="复制 HTML 到公众号" onClick={handleCopyHtml}>
                  复制到公众号
                </button>
              </div>
            </div>
          </div>

          <div className="preview-stage" style={{ background: theme.colors.pageBackground }}>
            <div className="preview-paper" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        </section>
      </main>
    </div>
  );
}
