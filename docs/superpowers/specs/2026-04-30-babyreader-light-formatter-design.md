# BabyReader Light Formatter Redesign

## Goal

Update the Markdown public-account formatter so the default visual system follows the local BabyReader Light Typora theme extracted in `../typora-babyreader/babyreader-light.css`.

The result should feel like a quiet writing and reading workbench: warm off-white app background, white article paper, warm gray text, gold accents, restrained borders, Songti title typography, and generous Chinese long-form reading rhythm.

## Reference

Primary reference:

- `../typora-babyreader/babyreader-light.css`
- `../typora-babyreader/babyreader-light-preview.html`

Key values to preserve:

- page background: `#fbfaf7`
- article paper: `#ffffff`
- soft surface: `#f7f1e8`
- alternate surface: `#fcf8f2`
- code surface: `#f6f1ea`
- body text: `#3f3a35`
- strong text: `#211f1c`
- muted text: `#736b62`
- dim text: `#a1988e`
- accent: `#c4a06a`
- border: `#e3d8c7`
- content width: `720px`
- article padding: `56px 40px`
- body font size: `18px`
- line height: `1.9`

## Scope

In scope:

- Make BabyReader Light the default theme and first preset.
- Keep existing formatter functions: Markdown input, local Markdown import, image import, theme import/export, live preview, and rich HTML copy.
- Update the article renderer so copied HTML carries BabyReader Light inline styles.
- Update the React app shell CSS to match the same warm, restrained visual language.
- Add regression tests for the BabyReader Light theme tokens and renderer output.

Out of scope:

- Replacing Markdown parsing or sanitization.
- Adding a full visual theme editor.
- Adding new dependencies for icons or component libraries.
- Publishing or deploying the app.

## Design

The app shell should move away from the current amber dashboard style and toward a Typora-like light workspace. The top bar stays compact and sticky. Controls use warm borders, white or soft beige surfaces, and the gold accent for primary actions. Panels use smaller radii and quieter shadows.

The article preview and copied HTML should be the most faithful part. It should use a white paper surface, 720px width, `56px 40px` padding, warm gray body text, Songti h1, sans h2 and h3, gold h2 divider, soft quote blocks, low-contrast code blocks, simple tables, 8px image radius, and an 80px gold separator.

Theme JSON compatibility should remain tolerant. Existing imported themes that omit newly introduced typography or color fields should merge with the BabyReader Light base defaults.

## Testing

Automated tests should prove:

- The default theme exposes BabyReader Light identity and core tokens.
- `renderMarkdown` emits BabyReader Light article shell styles.
- headings, paragraphs, blockquotes, code, images, horizontal rules, and tables get representative BabyReader Light inline styles.
- existing Markdown editing, local image, and import tests continue passing.

Manual verification should include:

- `pnpm test`
- `pnpm build`
- run the Vite dev server and inspect the app at desktop and narrow mobile widths.

## Notes

The formatter directory is not currently a git repository. The spec and plan are still written into the project docs, but commit steps cannot be executed unless the project is later placed under git.
