---
"@prastavna/anga": minor
---

Add `anga-disclosure`, the first supporting primitive for the agentic patterns.

The element is a native `<details>` with a native `<summary>` trigger, so the
expanded state, Enter/Space activation, focus order and hidden content are the
platform's. On top of that it adds:

- controlled `open`, with `change` emitted only for reader toggles so a
  framework-controlled value does not echo itself back;
- `summary` plus a `summary` slot for custom trigger markup;
- a `disabled` guard that leaves the tab order, sets `aria-disabled` and blocks
  pointer and keyboard activation;
- `plain` and `bordered` variants, with the chevron and content wired to house
  tokens.

The usual pipeline follows: generated React and Vue adapters, `web|react|vue`
subpath exports, SSR coverage, web/React/Vue conformance, a Playwright suite for
the native toggle and the disabled guard, and a `/docs/#/disclosure` reference
page with an axe gate.

Reasoning, trace and other collapsible compositions can now build on it.
