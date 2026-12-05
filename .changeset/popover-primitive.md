---
"@prastavna/anga": minor
---

Add `anga-popover`, the third supporting primitive.

A non-modal anchored surface in the top layer, built on the same popover and
positioning helpers as the menu and tooltip:

- `open` is a property, with `change` emitted only for reader toggles.
- `placement` and `offset` control the anchored position; the panel flips at the
  viewport edge and repositions on resize and scroll.
- Light dismiss on outside pointerdown and Escape. Escape returns focus to the
  trigger; `dismissible=false` opts out.
- `focus-on-open` moves focus to the first focusable content element or to the
  panel; ArrowDown opens from the trigger and does the same.
- `label` and `panel-role` cover dialog, region and the `none` case where the
  content already carries its own semantics.
- The trigger receives `aria-haspopup` and `aria-expanded`.

Includes generated adapters, subpath exports, SSR and conformance coverage, a
Playwright suite for the top layer, positioning, light dismiss, focus and the
no-role case, and a `/docs/#/popover` reference page with an axe gate.

Citations, model pickers and context cards can now build on it.
