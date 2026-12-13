---
"@prastavna/anga": minor
---

Add tree depth: lazy branches, tri-state checkboxes and drag-and-drop.

- `TreeItem.hasChildren` marks a lazy branch. Its first expand emits `load`
  once, shows a status row and keeps the open state when `items` is replaced
  with the children. Item updates no longer reset expansion or selection.
- `checkable` renders tri-state checkboxes. Parent state derives from enabled
  leaves; toggling a parent checks or clears them. Checked leaves are exposed
  through `checked` and the `check` event, and `aria-checked` replaces
  `aria-selected`.
- `dragAndDrop` reports `move` with `{ id, targetId, position }` and never
  mutates the data. Drops on the dragged item or its descendants are rejected.
  Alt+ArrowUp/Down is the keyboard reorder path.
