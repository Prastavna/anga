---
"@prastavna/anga": minor
---

Add four form primitives: `anga-textarea`, `anga-select`, `anga-checkbox` and
`anga-radio-group`. All participate in native forms through `ElementInternals`
and ship with generated React and Vue adapters, reference pages and conformance
specs.

`anga-select` and `anga-radio-group` take their options as data because native
selects read only options in their own tree and radios only group within one
tree. The radio group therefore keeps native arrow-key selection.
