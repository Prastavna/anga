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
   `scripts/generate.ts` writes `src/react/index.ts` and `src/vue/index.ts`.
5. The manifest is also the accessibility contract: docs, adapter generation and
   the conformance tests all read it.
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
(`/web`, `/react`, `/vue`, `/styles.css`), plus a private playground app and an
ADR directory. A multi-package monorepo was considered and deferred: at four
components the build and release cost outweighs the benefit, and the export map
makes a later split mechanical.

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
- `@prastavna/anga/web` registers every element, so importing one pulls all of
  them. Per-component entries are a follow-up.
- React requires ≥19 for native custom-element property/event handling, or the
  `@lit/react` wrapper (which is what we use).

## Deliberately deferred

- **Combobox.** The ARIA combobox pattern wants focus to stay in the input and
  use `aria-activedescendant`. IDREFs do not cross a shadow boundary, so options
  must live in the same tree as the input. That forces a decision between
  light-DOM rendering (styling and Lit templating trade-offs) and cloning option
  content into the shadow root. Not worth guessing; it needs its own ADR.
- **Menu, tooltip, select.** They need a top-layer/positioning strategy: native
  `popover` + CSS anchor positioning vs a positioning library such as Floating UI.
  Decide before writing the first one; retrofitting positioning is a rewrite.
- **SSR.** Declarative shadow DOM, stable ids across server and client, and
  hydration for Nuxt/Astro.
- **Real-browser CI.** happy-dom does not implement `attachInternals`,
  form participation, focus trapping or top-layer behaviour. Playwright now covers
  form submission, the dialog focus trap, tabs keyboard navigation and the switch;
  axe-core and multi-browser (Firefox/WebKit) coverage are still missing.
