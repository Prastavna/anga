# ADR 0001 — Component architecture

- **Status:** accepted
- **Date:** 2026-12-04
- **Deciders:** ANGA maintainers

## Context

Prastavna's apps are split roughly 60/40 Vue/React, with two Astro sites and two
Nuxt apps. A component library has to serve all of them, stay accessible, and be
maintainable by a small team. The original instinct was "write JavaScript
components, then compile them to React and Vue with a plugin".

## Decision

**Custom elements are the runtime. Framework adapters are generated, not
compiled.**

1. Every component is a custom element built on Lit.
2. Styling lives in the shadow root; theming goes through `--anga-*` tokens and
   `::part()`.
3. Form controls are form-associated custom elements (`ElementInternals`).
4. React and Vue adapters are generated from a per-component manifest.
   `scripts/generate.ts` writes one adapter module per component plus the
   `src/react/index.ts` and `src/vue/index.ts` barrels, and the package exposes
   per-component subpath exports.
5. The manifest is also the accessibility contract: adapter generation reads it,
   and a contract test verifies props, attributes, reflection, tokens and parts
   against the element implementation. The keyboard map remains the documented
   contract that the behavioural specs exercise.
6. The default theme is the Prastavna house style — "The Morning Edition": Red Hat type,
   zero radius, ink navy, hairline rules, 3px focus rings. An opt-in
   `themes/shadcn.css` bridge lets existing shadcn apps keep their own tokens.

## Why not a source-to-framework compiler

A Vite plugin transforms a _source language_. JSX works for React because JSX is
React's own source language. Vanilla DOM code is imperative (`appendChild`,
`addEventListener`) while idiomatic React is declarative (children,
reconciliation, `useSyncExternalStore`); slots are not children, and reactivity is
not assignment. A mechanical transform would either be a no-op or produce
unidiomatic output.

The two working precedents both prove the point:

- **Stencil** compiles to web components _first_, then wraps them. That is this ADR.
- **Mitosis** compiles from a restricted DSL it owns. That works, but the price is
  a language, a compiler, and permanent equivalence bugs.

Custom elements are the only interop that is a web standard rather than a build
step, and they are also the only option that serves Astro and plain HTML without
an adapter. The adapter generator gives the "write once, get React and Vue"
benefit without owning a compiler.

## Why this package layout

One publishable package, `@prastavna/anga`, with subpath exports
(`/web`, `/react`, `/vue`, `/ssr`, `/ssr-client`, `/styles.css`,
`/themes/shadcn.css`), plus a private playground app and an ADR directory. A
multi-package monorepo was considered and deferred: at eleven elements the build
and release cost outweighs the benefit, and the export map makes a later split
mechanical. Confirmed as a v0.1 decision.

## Update — v0.1 scope decisions (2026-12-04)

The first slice shipped input, switch, tabs and dialog. The remaining named
components and SSR were then scoped in. The decisions, in order:

**Tabs get a data-driven form.** `<anga-tabs tabs={[...]}>` is an alternative to
`<anga-tab slot="tab">`. Vue cannot forward a native `slot` attribute through a
component, so the slotted form forced raw custom elements in Vue templates. The
element reconciles the array into real light-DOM `<anga-tab>` children, so ids,
`aria-controls` and roving focus are unchanged. `tabs` is an array property
(`attribute: false`), which is why `PropType` grew an `array` variant.

**Combobox options are data.** The ARIA 1.2 pattern keeps focus in the input and
uses `aria-activedescendant`, an IDREF. IDREFs do not cross a shadow boundary, so
the input, listbox and options are rendered in one shadow root. That rules out
author-provided option markup for v0.1, but it is the only option that is correct
without cloning arbitrary content. The listbox is a `popover` so it is not
clipped by a dialog or scroll container.

**Top layer: native popover plus a small positioning helper.** Menu and tooltip
panels are `popover="manual"` surfaces in the shadow root; the trigger stays in
the light DOM so it remains the app's own button. `core/position.ts` measures the
anchor in viewport coordinates, flips on overflow and clamps to the viewport. This
avoided adding Floating UI as a dependency. `aria-controls` from a light-DOM
trigger to a shadow-DOM panel is deliberately omitted (it would be a cross-root
IDREF that browsers ignore); `aria-haspopup` and `aria-expanded` carry the state.

**SSR is a gate.** Element modules are import-safe on the server: registration is
guarded by `core/define.ts`, `ElementInternals` attachment is optional, and no
module touches DOM globals at import time. Two new entries use
`@lit-labs/ssr`: `ssr` renders a Lit template to declarative shadow DOM, and
`ssr-client` imports hydration support before registering elements. The gate has
two layers: a Node script asserts DSD output for every element, and the browser
suite parses that output, hydrates it and exercises every widget. Known
limitation: ARIA attributes that target _slotted light-DOM children_ cannot be
set by the server renderer (which uses a detached element instance), so they
apply at hydration; tab panels stay visible until then. Documented in
`docs/ssr.md`.

## Update — form completion (2026-12-05)

The form controls landed first; the next slice completed the form story rather
than adding a new component category.

**Button is form-associated.** A native `<button>` inside a shadow root cannot
submit its ancestor form, and a form-associated custom element is not a native
submitter either. `anga-button` therefore calls `form.requestSubmit()` for
`type=submit` and `form.reset()` for `type=reset`. A temporary hidden input
carries `name`/`value` into the submit event and is removed afterwards. The
resting `type` is `button`, so an accidental click cannot submit. Host
`aria-label`, `aria-pressed`, `aria-expanded` and `aria-haspopup` are forwarded
to the native button, because that is the element assistive technology sees.

**Checkbox group mirrors radio group.** Options are data, `value` is an array,
and `required` means "at least one", which native HTML cannot express for a
group. Checked values are submitted as repeated `FormData` entries under one
name. Single checkboxes stay independent; the group owns the shared label, hint
and error.

**Form-level validation is a helper plus a summary, not a form wrapper.** A
`<form>` rendered inside a shadow root would not own light-DOM controls, and a
light-DOM wrapper would either clobber authored children or need an awkward
slot-as-form design. Instead `validateForm(form)` returns labelled errors in
document order, and `anga-error-summary` renders them as an alert, takes focus
after a failed submit and focuses the failing control when an entry is
activated. Forms use `novalidate` so the submit handler runs before the browser
blocks submission.

**Native click is part of the manifest.** `@lit/react` only adds listeners
listed in its event map, so `onClick` passed as an ordinary React prop did not
reach the host. `EventSpec` can now mark an event as `native`: the React
adapter attaches it, while the Vue adapter leaves native events to Vue's own
bindings. `anga-button` declares `click`; custom events keep the existing
detail-typed path.

## Why shadow DOM everywhere

- Style isolation matters when 20+ apps share components and most use Tailwind.
- `::part()` plus tokens is a versionable styling API; class names are not.
- The cost is that ARIA IDREFs cannot cross the boundary. Mitigations:
  - form controls are form-associated, so `<label>` association, submission and
    validation work natively;
  - dialog derives its accessible name from the slotted title text rather than a
    cross-root `aria-labelledby`;
  - tabs keep tabs and panels in light DOM (they are the slotted children), so
    their `aria-controls` / `aria-labelledby` references resolve.

## Consequences

**Good**

- One behaviour implementation; fixes land everywhere.
- The same behavioural spec runs against web, React and Vue. A wrapper that drops
  a prop or swallows an event fails CI.
- Native browser features do the hard accessibility work.
- Works in Astro/HTML with no adapter at all.

**Bad**

- Shadow DOM limits cross-root styling and ARIA references. Documented per
  component; do not add a component that needs IDREFs across the boundary without
  a design pass.
- Native `<dialog>` does **not** trap focus across a slot boundary: it only
  considers DOM descendants, and slotted content is light DOM. ANGA implements
  focus cycling itself (see the browser suite). This is the kind of bug that only
  a real browser finds; happy-dom cannot.
- Lit adds ~5 kB gzip and a runtime dependency.
- Barrel imports still register every element. Per-component subpaths
  (`@prastavna/anga/web/input`, `/react/input`, `/vue/input`, …) exist for
  consumers that need a smaller graph.
- React requires ≥19 for native custom-element property/event handling, or the
  `@lit/react` wrapper (which is what we use).

## Update — Phase 1 and Phase 2 (2026-12-09)

The gap-closing phases added 18 elements and extended the data table. Each one
follows the same contract: element, manifest, unit spec, manifest fixture, docs
page and SSR case. The docs page, SSR case and fixture live in their own modules,
so adding a component no longer edits a shared 7,000-line content file.

New components:

- **Forms:** `multi-select`, `file-upload`, `number-input`, `time-input`,
  `masked-input`, `color-picker`, `rating`.
- **Data and hierarchy:** `tree`, `descriptions`, `statistic`, `list`.
- **Process and guidance:** `stepper`, `timeline`, `tour`, `infinite-scroll`.
- **Actions and foundation:** `button-group`, `split-button`, `avatar-group`.

`anga-data-table` now supports loading and error states, server-side paging,
column visibility, pointer column resizing, a sticky first column and a fixed
row-height virtual window. These are opt-in props, so the existing table
behaviour is unchanged.

The manifest grew an `object` prop type for `columnWidths`. The generator maps it
to the same `Object` constructor as `array`, and `pnpm gen` now formats the
generated React and Vue adapters after writing them, so generated output stays
stable under `vp check`.

Phase 3 remains separate: localization, an icon primitive, motion and z-index
tokens, a full forced-colors and print audit, and broader browser coverage for
the new composites.

## Update — Chart family (2026-12-12)

Charts became a family rather than one element. The split follows the manifest
contract: the manifest suite renders every documented part in one fixture, so a
single chart element with unrelated data models would force every part into
every fixture.

- `anga-chart` stays native SVG and dependency-free. It covers line, area, bar,
  grouped bar, stacked bar and sparkline, with a shared pure core for scales,
  ticks, paths, formatting and decimation. The existing `values` and `labels`
  API still works; `series` adds multi-series data.
- `anga-pie-chart` and `anga-scatter-chart` are separate native SVG elements
  because their data models are not `values` and `labels`.
- `anga-depth-chart` renders cumulative bid and ask depth on one shared quantity
  axis. Streaming paints paths once per frame and refreshes text on a trailing
  render.
- `anga-financial-chart` wraps TradingView Lightweight Charts. The engine and
  its accessibility plugin are regular dependencies, externalised in the build
  and loaded with a dynamic import. The server renders a shell, a summary and a
  capped table; the canvas arrives after hydration. Drawing tools use price
  lines for horizontal levels and a series primitive for trendlines and
  Fibonacci. `oklch()` and `color-mix()` tokens are normalised through a 1×1
  canvas before the library reads them.

The shared core lives under `web/chart/core` and is pure. Chart rules:

- Null is a gap, never a removed row, so labels, tooltips and tables stay
  aligned.
- Static charts expose `role="img"` and a hidden table. Interactive SVG charts
  use `role="application"` on the plot, with instructions, a live region and a
  keyboard cursor.
- Canvas charts keep a DOM mirror: a capped table, a visible summary and a live
  region. Canvas is never the only path.
- Screenshot baselines run in Chromium only. Interaction and accessibility run
  in Chromium, Firefox and WebKit.

## Deliberately deferred

- **Combobox breadth.** `anga-multi-select` covers multi-value chips. The
  single-select combobox still lacks option grouping, async loading
  (`aria-busy`) and author-provided option renderers.
- **Menu richness.** Checkbox and radio items shipped. Submenus and a richer
  section model are deferred.
- **Data table depth.** Virtualization is fixed-row-height only. Column filters,
  editable cells, keyboard column resizing, grouping and aggregation are
  deferred.
- **File transfer.** `anga-file-upload` is a picker and drop zone. It does not
  perform network uploads; the app owns transport and progress.
- **Colour depth.** `anga-color-picker` uses the native colour input, hex text
  and presets. Eyedropper, alpha and full colour-model editing are deferred.
- **Rich tooltips.** Text only; no slotted interactive content. (Interactive
  content belongs in a popover/dialog, not a tooltip.)
- **Styled surface positioning details.** The helper flips and clamps but does not
  do full collision avoidance or auto-placement; `popover` covers the top-layer
  requirement without a positioning dependency.
- **Platform features.** Localization/message catalog, an icon primitive, motion
  and z-index tokens, density, print styles and a complete forced-colors audit
  remain Phase 3 work.
- **Browser coverage.** happy-dom does not implement `attachInternals`, form
  participation, focus trapping or top-layer behaviour. Playwright and axe-core
  cover Chromium, Firefox and WebKit: form submission, the dialog focus trap,
  tabs/combobox/menu keyboard navigation, top-layer visibility, DSD hydration
  and serious/critical axe violations. The new reference pages add a live-render
  and axe gate; complex keyboard paths still rely on the unit specs.
- **SSR completeness for slotted ARIA.** The server renderer cannot reach
  light-DOM children, so tabs/menu items are fully wired at hydration, and
  data-driven tabs generate their tab strip on the client. Panels stay visible
  until hydration; the client hides inactive panels after reconciling state.
  See `docs/ssr.md`.
