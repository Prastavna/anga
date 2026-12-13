---
"@prastavna/anga": minor
---

Add a message catalog for interface strings.

- `@prastavna/anga/messages` exports `configureMessages()`, `resetMessages()` and
  `message()`. A partial translation merges over the English defaults.
- Covers shared labels for dialogs, data tables, pagination, carousel controls,
  number input steppers, combobox options, date and colour clear actions,
  attachments, trace statuses, code blocks and the calendar time row.
- Per-component props and attributes still take precedence.
- Date, time and number formatting remain on `Intl`.
- Add `docs/localization.md` with the catalog contract and RTL notes.
