---
"@prastavna/anga": minor
---

Promote `anga-menu` to stable and add the stateful menu pieces it was missing:
`anga-menu-label`, `anga-menu-group`, checkbox and radio items, shortcuts and
descriptions.

A `type="checkbox"` item toggles itself and emits `change` before the menu emits
`select`; a `type="radio"` item clears its siblings with the same `name`. The
menu now finds items through a group, not only as direct children, so grouping
does not break roving focus.
