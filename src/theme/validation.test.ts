import { describe, expect, it } from 'vitest';
import { parseThemeJson } from './validation';

describe('parseThemeJson', () => {
  it('rejects malformed theme payloads', () => {
    expect(() => parseThemeJson('{"bad":true}')).toThrow(/theme/i);
  });

  it('parses a valid partial theme payload', () => {
    const theme = parseThemeJson(
      JSON.stringify({
        name: 'Custom',
        colors: {
          accent: '#3366ff',
          text: '#111111',
        },
      }),
    );

    expect(theme.name).toBe('Custom');
    expect(theme.colors.accent).toBe('#3366ff');
    expect(theme.colors.text).toBe('#111111');
  });

  it('fills BabyReader Light defaults for newer theme tokens', () => {
    const theme = parseThemeJson(
      JSON.stringify({
        name: 'Custom',
        colors: {
          accent: '#3366ff',
        },
      }),
    );

    expect(theme.colors.dimText).toBe('#a1988e');
    expect(theme.colors.inlineCodeText).toBe('#9b6235');
    expect(theme.typography.titleFontFamily).toContain('Songti SC');
    expect(theme.typography.codeFontFamily).toContain('SF Mono');
  });
});
