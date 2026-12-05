---
"@prastavna/anga": minor
---

Add the trace composition: `anga-trace` and `anga-trace-item`.

- `anga-trace` is a labelled `role=list` with a configurable gap.
- `anga-trace-item` is a `role=listitem` with a status (pending, running, done,
  error), title, optional duration and an optional detail.
- Collapsible items reuse `anga-disclosure`, so the native summary keyboard and
  expanded state stay in one primitive. `collapsible=false` renders a static
  row for steps without detail.
- Status icons are decorative; a visually hidden word carries the state.
  Running uses the shared spinner.
- Custom titles use the `title` slot.

Includes generated adapters, subpath exports, SSR and conformance coverage, a
Playwright suite for list semantics, status words, the composed toggle and the
static row, and a `/docs/#/trace` reference page with an axe gate.

Reasoning, tool and plan patterns can now be documented compositions on top of
the trace.
