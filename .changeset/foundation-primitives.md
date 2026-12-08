---
"@prastavna/anga": minor
---

Add the foundation display primitives: `anga-card`, `anga-badge`, `anga-avatar`,
`anga-skeleton`, `anga-separator`, `anga-label`, `anga-empty` and `anga-alert`.

These are the pieces every screen needs before it can look like a product: a
surface, a status label, user identity, loading placeholders, a rule, a field
label, an empty state and an inline message. All eight follow the manifest
pipeline, so React and Vue adapters, subpath exports, reference tables and the
SSR gate are generated from the same contract.

Slot presence is read from the light DOM in `willUpdate`, so the first render is
correct on the client and during server rendering, where `slotchange` never
fires.
