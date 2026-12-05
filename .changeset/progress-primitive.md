---
"@prastavna/anga": minor
---

Add `anga-progress`, the second supporting primitive.

- `value` / `max` with clamping and a rounded visible percentage when
  `show-value` is set.
- A labelled bar is a real `progressbar` with `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow` and optional `value-text`. An unlabelled bar is decorative and
  `aria-hidden`, so it can sit beside its own text.
- `indeterminate` removes the value and animates a stripe; reduced motion turns
  that into a still, half-opacity bar.
- `tone` covers accent, success, warning and danger; `size` scales the track.
- The usual pipeline: generated adapters, subpath exports, SSR, web/React/Vue
  conformance, a Playwright suite for the value/animation/decorative paths and a
  `/docs/#/progress` reference page with an axe gate.

The context meter and attachment uploads can now share the same value and
accessibility contract.
