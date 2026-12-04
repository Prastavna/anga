# ANGA

Accessible, framework-agnostic UI components for Prastavna projects.

ANGA is **web components first**. Each component is a standards-based custom
element; React and Vue get thin, generated adapters over the same implementation.
There is no second rendering model to keep in sync, and the accessibility
behaviour is tested once and asserted from every framework.

- **One implementation.** `@prastavna/anga/web` is the product. React and Vue are adapters.
- **Real semantics.** Form controls use `ElementInternals` and participate in native `<form>`s.
- **Native where possible.** `<dialog>` owns the focus trap; `<input>` owns typing and Space.
- **The keyboard map is the contract.** It lives in each component manifest and the tests assert it.

## Install

```sh
pnpm add @prastavna/anga
```

## Vanilla / Astro

```ts
import "@prastavna/anga/styles.css";
import "@prastavna/anga/web";
```

```html
<anga-input name="email" type="email" label="Email" hint="We only use it for receipts." required>
</anga-input>

<anga-switch name="digest" label="Weekly digest"></anga-switch>
```

## React

```tsx
import "@prastavna/anga/styles.css";
import { Input, Switch, Tabs, Tab, TabPanel, Dialog } from "@prastavna/anga/react";

<Input label="Email" required onInput={(event) => console.log(event.detail.value)} />

<Tabs label="Account" onChange={(event) => console.log(event.detail.value)}>
  <Tab slot="tab" panel="profile">Profile</Tab>
  <Tab slot="tab" panel="billing">Billing</Tab>
  <TabPanel name="profile">…</TabPanel>
  <TabPanel name="billing">…</TabPanel>
</Tabs>
```

## Vue

```vue
<script setup lang="ts">
import "@prastavna/anga/styles.css";
import { Input, Tabs, TabPanel } from "@prastavna/anga/vue";
import { ref } from "vue";

const email = ref("");
</script>

<template>
  <Input v-model="email" label="Email" required />

  <Tabs v-model="tab" label="Account">
    <!-- Use the raw elements for slotted composition; the wrappers do not
         forward the native slot attribute. -->
    <anga-tab slot="tab" panel="profile">Profile</anga-tab>
    <anga-tab slot="tab" panel="billing">Billing</anga-tab>
    <TabPanel name="profile">…</TabPanel>
    <TabPanel name="billing">…</TabPanel>
  </Tabs>
</template>
```

## Components

| Element                                           | Adapters                    | Status |
| ------------------------------------------------- | --------------------------- | ------ |
| `<anga-input>`                                    | `Input`                     | stable |
| `<anga-switch>`                                   | `Switch`                    | stable |
| `<anga-tabs>` / `<anga-tab>` / `<anga-tab-panel>` | `Tabs` / `Tab` / `TabPanel` | stable |
| `<anga-dialog>`                                   | `Dialog`                    | stable |

Every component's manifest (props, events, slots, parts, tokens, keyboard map)
is exported from `@prastavna/anga/web` as `manifests`.

## Theming — The Morning Edition

The default theme is the Prastavna house style, taken from nivesh.trade: one
printed sheet, ink on paper, hairline rules, stamps, mono figures and **no rounded
corners**. Components read `--anga-*` custom properties and ship their own styles
in shadow roots, so they look consistent out of the box.

```ts
import "@prastavna/anga/styles.css";
```

Type is Red Hat Display (headings), Red Hat Text (prose) and Red Hat Mono
(figures). Install the fonts once; fallbacks are bundled in the tokens.

```sh
pnpm add @fontsource-variable/red-hat-display @fontsource-variable/red-hat-text @fontsource-variable/red-hat-mono
```

Override any token on `:root` or on a subtree:

```css
:root {
  --anga-color-accent: oklch(0.289 0.062 263.9);
  --anga-control-height: 2.25rem;
  --anga-radius-md: 0rem;
  --anga-focus-ring-width: 3px;
}
```

| Token                                                  | Default          | Role                            |
| ------------------------------------------------------ | ---------------- | ------------------------------- |
| `--anga-color-fg` / `-fg-muted`                        | ink / slate      | text                            |
| `--anga-color-bg` / `-bg-subtle`                       | paper / muted    | surfaces                        |
| `--anga-color-border` / `-strong`                      | rule / input     | hairlines                       |
| `--anga-color-accent` / `-fg`                          | ink navy / white | primary actions, checked states |
| `--anga-color-danger`                                  | red              | invalid, destructive            |
| `--anga-color-ring`                                    | blue-slate       | focus ring                      |
| `--anga-color-gain` / `-loss` / `-pending` / `-carbon` | market colours   | figures, stamps                 |
| `--anga-radius-sm` / `-md` / `-lg`                     | `0`              | corners                         |
| `--anga-control-height`                                | `2.25rem`        | h-9 control scale               |
| `--anga-focus-ring-width` / `-color`                   | `3px` / ring@50% | focus treatment                 |

Two editorial utilities live outside the shadow roots:
`.anga-eyebrow` (11px uppercase, `0.12em` tracking) and `.anga-figure` (mono,
tabular numerals).

Dark mode follows `prefers-color-scheme`, and can be forced with `.dark` (the
shadcn convention) or `data-anga-theme="dark"`.

### Following an existing shadcn theme

If the app already owns its theme (nivesh.trade and other shadcn apps), load the
bridge after the base stylesheet so the app's tokens win:

```css
@import "@prastavna/anga/styles.css";
@import "@prastavna/anga/themes/shadcn.css";
```

The bridge maps `--anga-*` to `--foreground`, `--card`, `--primary`, `--ring`,
`--border`, `--input`, `--muted-foreground`, `--destructive`, `--radius` and the
market colours, with Morning Edition fallbacks when a variable is missing.

## Accessibility notes

- Form controls are form-associated custom elements: they submit, reset and
  validate inside a real `<form>`.
- Dialog uses native `<dialog>.showModal()` for the top layer, inert background
  and Escape. Focus cycling is implemented by ANGA, because a native modal dialog
  only traps focus inside its DOM subtree and slotted content lives in the light
  DOM. Focus returns to the trigger on close.
- Tabs implement roving tabindex, arrow keys, Home/End, RTL-aware direction and
  both automatic and manual activation.
- `prefers-reduced-motion` and forced-colors are handled.
- Automated tests cover roles, state, ids and keyboard behaviour. **They do not
  prove screen-reader quality.** Manual NVDA + VoiceOver passes are a release
  gate for anything marked stable.
- Playwright runs the parts happy-dom cannot: form submission, the dialog focus
  trap and real keyboard events. `pnpm test:e2e`.

## Not in this slice

- Combobox, menu and tooltip: they need a positioning and top-layer decision
  first (see `docs/adr/0001-architecture.md`).
- Declarative shadow DOM / SSR serialisation.
- Per-component code splitting; `@prastavna/anga/web` registers all elements.
- Automated axe-core checks; the browser suite currently asserts behaviour, not
  contrast or rule coverage.
