---
"@prastavna/anga": minor
---

Complete the theming contract with motion, stacking, density and print tokens.

- Add `--anga-duration-*` and `--anga-ease-*` tokens. Every transition and
  animation uses them with a fallback, so the stylesheet stays optional.
- Add `--anga-z-*` tokens for in-flow layers and route the toaster, sticky table
  headers, data-table menus and chart overlays through them.
- Add `data-anga-density="compact"` for a tighter space scale and control height.
- Hide overlays, menus, toasts, tours and skeletons in print. Keep table headers
  on each page and avoid splitting table rows, cards and charts.
- Add a shared forced-colors baseline for native controls, selected states,
  panels, tracks and focus rings.
- Document the new tokens, density selector and print behavior in
  `docs/theming.md`.
