---
"@prastavna/anga": minor
---

Add combobox depth: groups, async loading and custom option content.

- `ComboboxOption.group` wraps consecutive options in a labelled
  `role="group"` without changing their flat order or keyboard indices.
- `manual` disables local filtering and emits `search` with the current query
  on each edit and when the listbox opens, so the app can request results.
- `loading` sets `aria-busy` on the listbox and shows a separate loading row;
  the empty message waits until loading finishes.
- `renderOption` replaces the option content and receives
  `{ active, selected, query }`. The row, roles and keyboard state stay with
  the combobox.
