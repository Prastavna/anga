---
"@prastavna/anga": minor
---

Add `anga-sidebar`, the last app-shell primitive.

It is an `<aside>` landmark with a built-in toggle that collapses to an icon
rail, an off-canvas toggle rail, or not at all. The header, navigation and footer
are slots. The app owns the responsive breakpoint and can listen for `toggle`;
the component never opens itself.

The sidebar ships with React and Vue adapters, a subpath export, an SSR case, a
reference page and conformance tests.
