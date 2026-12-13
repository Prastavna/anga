---
"@prastavna/anga": minor
---

Add data-table cell editing and variable-height virtual rows.

- `editable` makes cells editable; `TableColumn.editable` opts a column in or
  out. Double-click a cell, or focus it and press Enter or F2. Enter commits,
  Escape cancels, blur commits, and focus returns to the cell.
- Numbers and booleans are coerced back to their previous type. The new
  `cell-change` event carries the value, the previous value and the row.
- `variableRowHeight` measures rendered rows and rebuilds the virtual window
  from those heights; unmeasured rows use `rowHeight` as the estimate.
- Add `windowForHeights` as a tested table-model helper.
