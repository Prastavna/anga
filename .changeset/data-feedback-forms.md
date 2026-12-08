---
"@prastavna/anga": minor
---

Add the data, feedback, form, date, overlay and content families.

Data: `anga-table`, `anga-data-table`, `anga-pagination`, `anga-breadcrumb`.
Feedback: `anga-toast` and `anga-toaster`, including the imperative `toast()`
helper.
App shell: `anga-sheet` and `anga-alert-dialog`.
Forms: `anga-field`, `anga-slider`, `anga-toggle`, `anga-toggle-group`,
`anga-input-otp`, `anga-input-group`.
Dates and search: `anga-calendar`, `anga-date-picker`, `anga-command`.
Overlays: `anga-drawer`, `anga-hover-card`, `anga-context-menu`, `anga-menubar`.
Content: `anga-prose`, `anga-kbd`, `anga-item`, `anga-aspect-ratio`,
`anga-direction`, `anga-chart`.

Each component follows the manifest pipeline: generated React and Vue adapters,
per-component subpath exports, SSR cases and conformance tests.

`anga-field` copies the label to `aria-label` and the hint and error text to
`aria-description`, because an IDREF cannot cross the shadow boundary. A slotted
hint or error is light DOM, so it gets an id and a real `aria-describedby`
reference.
