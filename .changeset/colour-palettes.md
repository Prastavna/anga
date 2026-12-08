---
"@prastavna/anga": minor
---

Replace the geometry presets with colour palettes and a light/dark theme.

`soft` and `compact` are removed, and `funky` is no longer a design system. The
Morning Edition geometry (square corners, control scale, type) is now fixed, and
three colour palettes ship as plain token files:

- `@prastavna/anga/palettes/neutral.css` — the default ink-on-paper palette.
- `@prastavna/anga/palettes/vibrant.css` — indigo, emerald, amber, magenta and coral on clean paper.
- `@prastavna/anga/palettes/funky.css` — riso pink, fluorescent ink and hard shadows.

Choose one with `data-anga-palette="vibrant"` on `<html>` or a subtree. Light
and dark stay on `data-anga-theme` (or `.dark`) and work with every palette.

The `./themes/soft.css`, `./themes/compact.css` and `./themes/funky.css` export
subpaths are removed; `./themes/shadcn.css` is unchanged. Tailwind's palette
variants are now `anga-neutral`, `anga-vibrant` and `anga-funky`.

The playground and docs gain a palette switcher and a system-aware sun/moon
theme toggle in the header. Saved `ocean` and `violet` choices from earlier
builds resolve to `vibrant`.
