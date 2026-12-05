# Server rendering (Nuxt, Astro, plain Node)

ANGA treats server rendering as a v0.1 gate. There are two levels, and it helps
to pick deliberately.

1. **SSR-safe imports (always on).** Every element module can be imported in a
   server bundle. Registration is guarded, `ElementInternals` is optional, and no
   module touches `window`, `document` or `customElements` at import time. Vue
   and Astro can therefore server-render the _tags_ without a crash.
2. **Declarative shadow DOM (opt-in).** If you want the component's shadow markup
   in the first HTML response — no flash of unstyled content, content present for
   crawlers — render it with `@prastavna/anga/ssr` and hydrate with
   `@prastavna/anga/ssr-client`.

Without level 2, a server-rendered `<anga-input>` is an empty custom element
until its definition loads; that is normal custom-element behaviour, not a bug.

## The two entries

```ts
// server only
import { html } from "lit";
import { renderToString } from "@prastavna/anga/ssr";

const markup = await renderToString(
  html`<anga-input name="email" label="Email" hint="Receipts only" required></anga-input>`,
);
```

`renderToString` returns the element plus
`<template shadowrootmode="open">…</template>`. `ssr` also re-exports every
element class and the manifests, so a server bundle can use the same imports.

```ts
// browser, before any element is used
import "@prastavna/anga/ssr-client";
```

This entry imports Lit's `lit-element-hydrate-support` **first**, then registers
the elements. The support module must be evaluated before Lit. If you import
element modules yourself, keep this order:

```ts
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import "@prastavna/anga/web";
```

Hydration reuses the server shadow roots. Server-generated ids stay stable; the
test suite asserts this in Chromium, Firefox and WebKit.

## Tabs in the first response

`<anga-tabs>` cannot hide its own panels while server rendering: the renderer
instantiates a detached element, so it never sees the slotted
`<anga-tab-panel>` children. Without help the first paint would show every
panel until hydration.

`renderToString` therefore fixes the markup it returns: it reads `value` (or the
first enabled tab) and adds `hidden` to the panels the client would hide. The
first paint matches the hydrated state, and no-JavaScript readers still see the
selected panel.

If you render through `@lit-labs/ssr` directly rather than `renderToString`, add
the attribute yourself — `hidden` on every inactive panel, never on the active
one:

```html
<anga-tabs value="profile">
  <anga-tab slot="tab" panel="profile">Profile</anga-tab>
  <anga-tab slot="tab" panel="billing">Billing</anga-tab>
  <anga-tab-panel name="profile">Profile settings</anga-tab-panel>
  <anga-tab-panel name="billing" hidden>Invoices</anga-tab-panel>
</anga-tabs>
```

Authored `hidden` attributes are left untouched, so you can always control the
first paint by hand.

## Astro

Astro can call the renderer in frontmatter and inject the markup:

```astro
---
import { html } from "lit";
import { renderToString } from "@prastavna/anga/ssr";

const form = await renderToString(html`
  <anga-input name="email" label="Email" required></anga-input>
  <anga-switch name="digest" label="Weekly digest"></anga-switch>
`);
---

<Fragment set:html={form} />

<script>
  import "@prastavna/anga/ssr-client";
</script>
```

Astro bundles the `<script>` for the client. If you only need SSR-safe imports,
skip `renderToString` and use the elements directly; the browser upgrades them.

## Nuxt

Vue templates render custom-element tags, not Lit shadow DOM. To ship declarative
shadow DOM from Nuxt, render the component markup in a server route and inject
the result:

```ts
// server/api/anga-form.get.ts
import { html } from "lit";
import { renderToString } from "@prastavna/anga/ssr";

export default defineEventHandler(() =>
  renderToString(html`
    <anga-input name="email" label="Email" required></anga-input>
    <anga-switch name="digest" label="Weekly digest"></anga-switch>
  `),
);
```

```vue
<!-- app/pages/settings.vue -->
<script setup lang="ts">
const { data: form } = await useFetch("/api/anga-form");
</script>

<template>
  <div v-html="form" />
</template>
```

```ts
// plugins/anga.client.ts
import "@prastavna/anga/ssr-client";
```

The plugin is client-only (`.client.ts`) so the hydration-support import never
runs on the server. If you prefer to keep the tags in the Vue template instead of
`v-html`, that also works — you just get client-rendered shadow roots rather than
DSD.

## Deferring hydration

Lit supports `defer-hydration`; set it when another script must run first, then
remove the attribute:

```html
<anga-input label="Email" defer-hydration></anga-input>
```

## Current limits

These are honest boundaries of the v0.1 design, not surprises:

- **Light-DOM ARIA wiring happens on hydration.** Tabs and menu items are slotted
  light-DOM children; the server renderer creates a detached element instance
  without those children, so it cannot set `aria-selected`, `role="tab"` on
  authored tabs, or a tooltip's `aria-describedby` in the first response.
  Panel visibility is the exception: `renderToString` marks inactive panels
  `hidden`, so content does not flash (see "Tabs in the first response").
- **Form values need hydration.** `ElementInternals` exists in the server shim
  but submitted values are a client concern. A form containing ANGA controls
  submits correctly once the elements are hydrated.
- **Open dialogs render with the `open` attribute.** That makes the content
  visible without JavaScript; on hydration the client upgrades it to
  `showModal()` so it joins the top layer and gets the focus trap.
- **Data-driven tabs generate their `<anga-tab>` elements on the client.** The
  panels (and therefore the content) are server-rendered; the tab strip appears
  at hydration.
- **Styles are repeated per shadow root.** Lit's SSR output includes each
  element's CSS inside its declarative shadow root. The repetition compresses
  extremely well (ten `<anga-input>` instances are ~56 kB raw but ~2 kB gzip),
  so serve SSR HTML compressed; the SSR gate guards the compressed payload
  against regressions.
- **Ids are per-process.** `nextId` includes a per-realm suffix, because a
  hydrated page restarts its counter at zero and would otherwise collide with
  server ids. Server and client sequences need not match numerically; hydration
  reuses the server ids because the shadow roots are not re-rendered. Do not
  assume a specific id value across processes, and do not use raw SSR HTML as a
  long-lived cache key: render per request or normalize the generated ids.

The SSR gate itself runs in CI:

```sh
pnpm test        # includes scripts/ssr-check.ts (Node, DSD assertion per element)
pnpm test:e2e    # browsers parse the DSD, hydrate it, then exercise it
```
