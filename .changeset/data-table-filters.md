---
"@prastavna/anga": minor
---

Add data-table column filters and keyboard column resizing.

- `filterable` shows a filter field for every column; a column can opt in on
  its own with `filterable: true`. Filters combine with the search field,
  reset the page and are reported through the new `filter` event.
- `filters` holds the per-column queries. In server-side mode the filters are
  sent with `query` instead of being applied locally.
- The column resize handle is now a keyboard-reachable separator with
  `aria-valuenow`. Arrow keys resize by 16px, Shift by 64px, and the direction
  follows RTL.
