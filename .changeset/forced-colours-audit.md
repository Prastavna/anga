---
"@prastavna/anga": patch
---

Complete the per-component forced-colours audit for state carried by colour.

- Selected tree rows and checked tree boxes, selected tabs, the current
  pagination page, the active stepper, selected calendar days and range
  previews now use `Highlight`, `HighlightText`, `CanvasText` or `ButtonText`
  explicitly.
- Drop targets in the tree use a `Highlight` outline.
- The colour-picker swatch opts out of forced colour adjustment so the chosen
  colour stays visible.
- Add a browser suite that emulates `forcedColors: active` and checks these
  states against the engine's resolved `Highlight`.
