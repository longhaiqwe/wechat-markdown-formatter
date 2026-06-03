# Markdown 公众号排版器 Design

**Date:** 2026-04-09

## Goal

Build a pure web, Markdown-first公众号排版器 that works without Feishu services. The user pastes Markdown from Obsidian into the app, adjusts a preset theme plus a small set of high-frequency style controls, previews the result in a WeChat-friendly reading layout, and copies the generated HTML for publishing.

## Product Boundaries

### In Scope

- Paste or type Markdown directly in the browser
- Parse common article structures:
  - headings
  - paragraphs
  - bold / emphasis / links
  - unordered and ordered lists
  - blockquotes
  - fenced code blocks
  - images
  - horizontal rules
- Support Obsidian-friendly callout syntax such as `> [!NOTE]`
- Provide 4-6 preset themes
- Allow focused customization of high-frequency settings:
  - body font size
  - line height
  - paragraph spacing
  - theme accent color
  - heading colors
  - image radius
  - quote / callout style
- Real-time preview
- Import and export theme JSON
- Copy the generated HTML

### Out of Scope

- Feishu integration
- AI rewrite / one-click typesetting
- AI cover generation
- Rich text WYSIWYG authoring
- Multi-user collaboration

## User Experience

The product is a single-page workbench:

1. Left column: Markdown input editor with a sample loader and clear action
2. Center column: live mobile-like preview of the rendered article
3. Right column: preset themes, styling controls, and import/export actions

The main feeling should be "editorial workbench" rather than generic dashboard: paper-like preview, visible craft controls, and deliberate typography suited for long-form Chinese reading.

## Core Flow

1. User pastes Markdown from Obsidian
2. App parses Markdown into sanitized HTML
3. Renderer applies theme-specific inline styles to article elements
4. Preview updates immediately
5. User tweaks a small set of controls or switches preset themes
6. User copies generated HTML for use in a public account editor

## Architecture

### Rendering Strategy

Use a Markdown-to-styled-HTML pipeline instead of a CSS-class-based preview-only renderer.

Reasoning:

- We need preview and copy to share the same result
- Inline styles are easier to preserve when copying HTML into external editors
- The transformation pipeline can stay independent from React UI code

### App Layers

- `theme` layer: theme token model, defaults, presets, import/export validation
- `renderer` layer: Markdown parsing, sanitization, DOM transformation, inline style application
- `ui` layer: editor, preview, theme controls, toolbar actions

## Content Model

The first version treats Markdown as article content and maps it into these visual blocks:

- `h1`, `h2`, `h3`
- paragraph
- list
- blockquote
- callout block from Obsidian syntax
- image figure
- code block
- divider / page break

This is enough to cover the tutorial's important styling targets without overbuilding a full document AST editor.

## Theme Model

Each theme stores only the tokens needed for the first version:

- page background
- article card background
- text color
- muted text color
- accent color
- heading colors
- font families
- body font size
- line height
- paragraph spacing
- content width
- image radius
- quote border color
- quote background
- callout palette

Preset themes should feel intentionally different, for example:

- clean default
- editorial amber
- cyber mint
- midnight slate
- rose studio

## Error Handling

- Empty input shows a friendly empty state and a "load sample" action
- Invalid imported JSON shows an inline error and leaves the current theme unchanged
- Copy failure shows a clear fallback message with instructions to select and copy manually
- Unsupported Markdown constructs degrade gracefully into normal HTML rendering

## Testing Strategy

The most important tests are behavior-focused:

- renderer turns Markdown headings, lists, quotes, and images into styled HTML
- Obsidian callouts become highlight blocks
- sanitization removes unsafe markup
- theme import validation rejects invalid JSON shape
- UI updates preview when Markdown changes

## Success Criteria

The first version is successful if:

- a Markdown article can be pasted in and previewed immediately
- switching themes visibly changes the output
- high-frequency controls affect the preview in real time
- exported or copied HTML comes from the same rendering pipeline as the preview
- the interface feels polished enough to use as a real writing companion with Obsidian
