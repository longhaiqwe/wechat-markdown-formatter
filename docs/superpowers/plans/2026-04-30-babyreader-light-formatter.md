# BabyReader Light Formatter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the public-account Markdown formatter so its default theme and workbench match the local BabyReader Light Typora theme.

**Architecture:** Keep the current React + TypeScript + Vite app. Update the theme token model, preset values, inline Markdown renderer, and global CSS while preserving the existing Markdown-to-sanitized-inline-HTML pipeline.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, marked, DOMPurify.

---

## File Structure

- Modify `src/theme/types.ts` to add the small number of typography and color tokens needed by BabyReader Light.
- Modify `src/theme/presets.ts` to make BabyReader Light the default preset and keep previous presets compatible.
- Modify `src/theme/validation.test.ts` to prove partial theme imports merge new default tokens.
- Modify `src/renderer/renderMarkdown.test.ts` to lock BabyReader Light renderer styles.
- Modify `src/renderer/renderMarkdown.ts` to emit BabyReader Light inline article styles.
- Modify `src/app/App.tsx` to adjust default status copy and empty preview shell.
- Modify `src/styles/global.css` to restyle the app shell as a light BabyReader workbench.

## Task 1: Theme Tokens

**Files:**
- Modify: `src/theme/types.ts`
- Modify: `src/theme/presets.ts`
- Test: `src/theme/validation.test.ts`

- [ ] **Step 1: Write the failing tests**

Add assertions that `parseThemeJson` fills new BabyReader Light defaults:

```ts
expect(theme.colors.dimText).toBe('#a1988e');
expect(theme.colors.inlineCodeText).toBe('#9b6235');
expect(theme.typography.titleFontFamily).toContain('Songti SC');
expect(theme.typography.codeFontFamily).toContain('SF Mono');
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm test src/theme/validation.test.ts`

Expected: fail because `dimText`, `inlineCodeText`, `titleFontFamily`, and `codeFontFamily` do not exist yet.

- [ ] **Step 3: Implement minimal tokens and presets**

Add these fields to the theme types and BabyReader Light base theme:

```ts
dimText: '#a1988e',
inlineCodeBackground: '#f2ece4',
inlineCodeText: '#9b6235',
border: '#e3d8c7',
quoteOutline: 'rgba(196, 160, 106, 0.58)',
codeBorder: 'rgba(95, 75, 49, 0.12)',
titleFontFamily: '"Songti SC", "Iowan Old Style", Georgia, serif',
codeFontFamily: '"SF Mono", "JetBrains Mono", Menlo, "Courier New", monospace',
```

- [ ] **Step 4: Run test to verify pass**

Run: `pnpm test src/theme/validation.test.ts`

Expected: pass.

## Task 2: Article Renderer

**Files:**
- Modify: `src/renderer/renderMarkdown.test.ts`
- Modify: `src/renderer/renderMarkdown.ts`

- [ ] **Step 1: Write the failing renderer tests**

Add tests that check article shell, h1, h2, blockquote, inline code, pre, image, hr, table, th, and td inline styles contain BabyReader Light values.

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm test src/renderer/renderMarkdown.test.ts`

Expected: fail because the current renderer still emits the older amber editorial styles.

- [ ] **Step 3: Implement BabyReader Light renderer styles**

Update `styleElement`, `styleImage`, `styleCallout`, `styleMissingImage`, and `styleTree` to use the BabyReader Light rhythm:

```ts
article: maxWidth 720, padding '56px 40px', background '#ffffff'
h1: title font, 32px, 1.25, margin '0 0 16px'
h2: sans font, 24px, 1.35, margin '48px 0 20px', gold divider
p: 18px, 1.9, margin '0 0 20px'
blockquote: soft beige background, gold border, 8px radius
code: soft inline code colors
pre: soft code block, border, 8px radius
img: no shadow, 8px radius, 24px vertical margin
hr: 80px x 2px gold bar
table/th/td: BabyReader Light table surfaces and borders
```

- [ ] **Step 4: Run renderer tests**

Run: `pnpm test src/renderer/renderMarkdown.test.ts`

Expected: pass.

## Task 3: Workbench UI

**Files:**
- Modify: `src/app/App.tsx`
- Modify: `src/styles/global.css`
- Test: `src/app/App.test.tsx`

- [ ] **Step 1: Run existing app tests**

Run: `pnpm test src/app/App.test.tsx`

Expected: pass before UI-only edits.

- [ ] **Step 2: Restyle App shell**

Update labels and CSS so the workbench uses BabyReader Light colors, compact topbar, quiet panels, 8px radius surfaces, warm gold primary action, system fonts, and a white preview paper.

- [ ] **Step 3: Run app tests**

Run: `pnpm test src/app/App.test.tsx`

Expected: pass because behavior and accessible names remain stable.

## Task 4: Full Verification

**Files:**
- Modify only if tests expose a real issue.

- [ ] **Step 1: Run all automated tests**

Run: `pnpm test`

Expected: pass.

- [ ] **Step 2: Build**

Run: `pnpm build`

Expected: pass and emit Vite production assets.

- [ ] **Step 3: Start dev server**

Run: `pnpm dev --host 127.0.0.1`

Expected: Vite serves the app on an available local port.

- [ ] **Step 4: Manual visual check**

Open the local URL. Confirm the first viewport shows the working formatter, the app uses BabyReader Light colors, text does not overlap at desktop or mobile widths, and the preview resembles `typora-babyreader/babyreader-light-preview.html`.

## Self-Review

- Spec coverage: the plan covers default theme, renderer output, app shell, compatibility, tests, build, and visual verification.
- Placeholder scan: no placeholders remain.
- Type consistency: new token names are `dimText`, `inlineCodeBackground`, `inlineCodeText`, `border`, `quoteOutline`, `codeBorder`, `titleFontFamily`, and `codeFontFamily`.
