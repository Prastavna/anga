---
"@prastavna/anga": minor
---

Add nested menus with `anga-submenu`.

- New `anga-submenu` element with a `label` property, a top-layer nested panel
  and the same roving focus, typeahead and Escape behaviour as `<anga-menu>`.
- The row joins the parent roving order; nested items do not leak into it.
  A nested choice bubbles one `select` event to the parent, which closes the
  whole surface when `close-on-select` is on.
- Works inside `<anga-menu>` and `<anga-context-menu>`. The panel opens toward
  the inline end, mirrors its chevron in RTL and swaps the expand/collapse
  arrows.
- Adds the `web/submenu`, `react/submenu` and `vue/submenu` exports, an SSR
  case and desktop browser coverage for placement and direction.
