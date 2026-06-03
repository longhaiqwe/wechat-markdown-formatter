import { baseTheme } from './presets';
import type { Theme, ThemeColors, ThemeInput, ThemeMedia, ThemeTypography } from './types';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeSection<T extends Record<string, unknown>>(base: T, input?: Partial<T>): T {
  if (!input) {
    return { ...base };
  }

  return {
    ...base,
    ...input,
  };
}

function mergeTheme(input: ThemeInput): Theme {
  return {
    ...baseTheme,
    ...input,
    id: typeof input.id === 'string' && input.id.trim() ? input.id : baseTheme.id,
    name: typeof input.name === 'string' && input.name.trim() ? input.name : baseTheme.name,
    colors: mergeSection<ThemeColors>(baseTheme.colors, input.colors),
    typography: mergeSection<ThemeTypography>(baseTheme.typography, input.typography),
    media: mergeSection<ThemeMedia>(baseTheme.media, input.media),
  };
}

export function parseThemeJson(json: string): Theme {
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('Theme JSON 解析失败，请检查格式。');
  }

  if (!isObject(parsed)) {
    throw new Error('Theme JSON 必须是对象。');
  }

  if ('colors' in parsed && !isObject(parsed.colors)) {
    throw new Error('Theme colors 字段必须是对象。');
  }

  if ('typography' in parsed && !isObject(parsed.typography)) {
    throw new Error('Theme typography 字段必须是对象。');
  }

  if ('media' in parsed && !isObject(parsed.media)) {
    throw new Error('Theme media 字段必须是对象。');
  }

  if (!('name' in parsed || 'colors' in parsed || 'typography' in parsed || 'media' in parsed)) {
    throw new Error('Theme JSON 缺少可识别的主题字段。');
  }

  return mergeTheme(parsed as ThemeInput);
}
