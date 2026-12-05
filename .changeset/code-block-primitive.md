---
"@prastavna/anga": minor
---

Add `anga-code-block`, the fourth supporting primitive.

- A bordered code surface with an optional filename, language label and a
  focusable, scrollable code region. Syntax highlighting stays app-side.
- `code` supplies plain text; when it is empty the default slot supplies the
  code, so an app can slot highlighted markup.
- The copy button attempts the Clipboard API and emits `copy` with
  `{ code, copied }`. A failed write still reports the code so the app can
  provide a fallback.
- `copy-label` and `copied-label` localize the button, and `wrap` switches long
  lines from horizontal scroll to wrapping.

Includes generated adapters, subpath exports, SSR and conformance coverage, a
Playwright suite for the header, copy event, slot source and wrap variant, and a
`/docs/#/code-block` reference page with an axe gate.
