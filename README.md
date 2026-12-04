# ANGA

Accessible, framework-agnostic UI components. Web components first, with
generated React and Vue adapters.

```
packages/anga/       @prastavna/anga — components, adapters, tests
apps/playground/     vanilla demo + manual accessibility surface
docs/adr/            architecture decisions
docs/ssr.md          Nuxt/Astro rendering recipe and limits
```

## Commands

```sh
pnpm install
pnpm gen             # regenerate React/Vue adapters from manifests
pnpm dev             # playground at http://localhost:5173
pnpm test            # web/React/Vue conformance + the Node SSR gate
pnpm test:e2e        # Chromium: a11y, top layer, hydration
pnpm check           # lint, format and type check
pnpm build           # build the package
```

## Design in one paragraph

A component is a custom element plus a manifest. The manifest declares props,
events, slots, parts, tokens and the keyboard contract. The generator turns the
manifest into React and Vue wrappers; the conformance suite runs the same
behavioural specs against all three. Adding a component means writing the element,
the manifest, and one spec — the adapters and docs follow.

Start with `docs/adr/0001-architecture.md`, then
`packages/anga/src/web/input/element.ts` for the shape of a form control and
`packages/anga/src/web/tabs/tabs-element.ts` for a composite widget.
