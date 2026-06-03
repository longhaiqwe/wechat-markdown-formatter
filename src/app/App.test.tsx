import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, describe, vi } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('updates the preview when markdown changes', async () => {
    const user = userEvent.setup();

    render(<App />);

    const editor = screen.getByLabelText(/markdown 编辑器/i);
    await user.clear(editor);
    await user.type(editor, '# 新标题');

    expect(await screen.findByText('新标题')).toBeInTheDocument();
  });

  it('renders the core toolbar actions', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /复制 html/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /复制到 x 长文/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /导出主题/i })).toBeInTheDocument();
  });

  it('switches the article preview between 14px, 16px, and 18px font sizes', async () => {
    const user = userEvent.setup();

    render(<App />);

    const editor = screen.getByLabelText(/markdown 编辑器/i);
    fireEvent.change(editor, {
      target: {
        value: '正文测试',
      },
    });

    const previewPanel = screen.getByRole('heading', { name: /公众号阅读视图/i }).closest('section');
    expect(previewPanel).not.toBeNull();
    const preview = within(previewPanel as HTMLElement);

    expect(await preview.findByText('正文测试')).toHaveStyle({ fontSize: '16px' });

    expect(screen.getByRole('button', { name: /标准字号 16px/i })).toHaveAttribute('aria-pressed', 'true');

    const smallFontButton = screen.getByRole('button', { name: /小号 14px/i });
    await user.click(smallFontButton);

    await waitFor(() => {
      expect(preview.getByText('正文测试')).toHaveStyle({ fontSize: '14px' });
    });
    expect(smallFontButton).toHaveAttribute('aria-pressed', 'true');

    const largeFontButton = screen.getByRole('button', { name: /大号 18px/i });
    await user.click(largeFontButton);

    await waitFor(() => {
      expect(preview.getByText('正文测试')).toHaveStyle({ fontSize: '18px' });
    });
    expect(largeFontButton).toHaveAttribute('aria-pressed', 'true');
  });

  const createObjectURLMock = vi.fn(() => 'blob:cover-image');
  const revokeObjectURLMock = vi.fn();

  beforeEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURLMock,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURLMock,
    });
  });

  afterEach(() => {
    createObjectURLMock.mockReset();
    revokeObjectURLMock.mockReset();
  });

  it('renders imported local images in the preview', async () => {
    const user = userEvent.setup();

    render(<App />);

    const editor = screen.getByLabelText(/markdown 编辑器/i);
    fireEvent.change(editor, {
      target: {
        value: '![[cover.png]]',
      },
    });

    const file = new File(['image'], 'cover.png', { type: 'image/png' });
    const input = screen.getByLabelText(/导入图片文件/i);
    await user.upload(input, file);

    const image = await screen.findByRole('img', { name: /cover/i });
    expect(image).toHaveAttribute('src', 'blob:cover-image');
  });

  it('loads a local markdown file into the editor and preview', async () => {
    const user = userEvent.setup();

    render(<App />);

    const file = new File(['# 从文件导入\n\n这是文件里的正文。'], 'article.md', {
      type: 'text/markdown',
    });
    const input = screen.getByLabelText(/导入 markdown 文件/i);
    await user.upload(input, file);

    const editor = screen.getByLabelText(/markdown 编辑器/i) as HTMLTextAreaElement;
    await waitFor(() => {
      expect(editor.value).toContain('# 从文件导入');
    });
    expect(await screen.findByText('从文件导入')).toBeInTheDocument();
    expect(screen.getByText('这是文件里的正文。')).toBeInTheDocument();
  });
});
