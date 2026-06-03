export type ThemeColors = {
  pageBackground: string;
  cardBackground: string;
  text: string;
  mutedText: string;
  dimText: string;
  accent: string;
  headingPrimary: string;
  headingSecondary: string;
  quoteBorder: string;
  quoteBackground: string;
  codeBackground: string;
  codeText: string;
  inlineCodeBackground: string;
  inlineCodeText: string;
  border: string;
  quoteOutline: string;
  codeBorder: string;
  divider: string;
  calloutNoteBackground: string;
  calloutNoteBorder: string;
  calloutTipBackground: string;
  calloutTipBorder: string;
  calloutWarningBackground: string;
  calloutWarningBorder: string;
};

export type ThemeTypography = {
  bodyFontFamily: string;
  headingFontFamily: string;
  titleFontFamily: string;
  codeFontFamily: string;
  bodyFontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  contentWidth: number;
};

export type ThemeMedia = {
  imageRadius: number;
};

export type Theme = {
  id: string;
  name: string;
  colors: ThemeColors;
  typography: ThemeTypography;
  media: ThemeMedia;
};

export type ThemeInput = Partial<Theme> & {
  colors?: Partial<ThemeColors>;
  typography?: Partial<ThemeTypography>;
  media?: Partial<ThemeMedia>;
};
