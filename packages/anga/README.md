# ANGA

Accessible, framework-agnostic UI components for Prastavna projects.

ANGA is **web components first**. Each component is a standards-based custom
element; React and Vue get thin, generated adapters over the same implementation.
There is no second rendering model to keep in sync, and the accessibility
behaviour is tested once and asserted from every framework.

- **One implementation.** `@prastavna/anga/web` is the product. React and Vue are adapters.
- **Real semantics.** Form controls use `ElementInternals` and participate in native `<form>`s.
- **Native where possible.** `<dialog>` owns the top layer; `<input>` owns typing and Space.
- **The keyboard map is the contract.** It lives in each component manifest and the tests assert it.
- **SSR is a gate, not an afterthought.** Elements import safely on the server and
  render to declarative shadow DOM (see [Server rendering](#server-rendering)).

## Install

The package is published to GitHub Packages, which requires authentication even
though the package is public. Add the registry and a token to your project's
`.npmrc`:

```ini
@prastavna:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Set `GITHUB_TOKEN` to a GitHub token with `read:packages` (a classic PAT or a
fine-grained token for the `Prastavna` organization), then install:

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

<anga-combobox name="city" label="City"></anga-combobox>

<anga-menu label="Project actions">
  <button slot="trigger" type="button">Actions</button>
  <anga-menu-item value="rename">Rename project</anga-menu-item>
  <anga-menu-item value="duplicate">Duplicate</anga-menu-item>
  <anga-menu-separator></anga-menu-separator>
  <anga-menu-item value="delete" disabled>Delete (locked)</anga-menu-item>
</anga-menu>

<anga-tooltip content="Archived projects can be restored for 30 days.">
  <button type="button">Archive rules</button>
</anga-tooltip>
```

The combobox listbox is configured as data, not markup:

```ts
const city = document.querySelector("anga-combobox");
city.options = [
  { value: "mumbai", label: "Mumbai", description: "Maharashtra" },
  { value: "kochi", label: "Kochi", description: "Kerala" },
];
```

Options must be data because `aria-activedescendant` cannot cross a shadow
boundary: the input and listbox have to share one tree. The listbox is a
top-layer popover, so a dialog or scroll container cannot clip it.

## Icons

`anga-icon` renders inline SVG from a small registry. The icon is decorative by
default, so a button with visible text does not announce a second name:

```html
<anga-button>
  <anga-icon slot="prefix" name="check"></anga-icon>
  Save changes
</anga-button>

<anga-button aria-label="Search">
  <anga-icon name="search"></anga-icon>
</anga-button>

<anga-icon name="info" label="Information"></anga-icon>
```

The core set covers common controls: `check`, `x`, `search`, `chevron-*`,
`arrow-*`, `calendar`, `clock`, `file`, `user`, `play`, `pause` and status icons.
Register product icons from `@prastavna/icons` or your own data:

```ts
import { registerIcon, registerIcons } from "@prastavna/anga/icons";
import { alarm, alarmFilled } from "@prastavna/icons/time";

registerIcon("alarm", alarm);
registerIcons({ alarm, alarmFilled });
```

A filled icon is indexed by its stable name as well as the key you pass. The
last line registers `alarm`, `alarmFilled` and `alarm-filled`, so
`<anga-icon name="alarm" variant="filled">` resolves. Filled variants are still
experimental in `@prastavna/icons`: the core set stays outline-only and falls
back to the outline when no filled icon is registered.

The registry is module state. Register consumer icons before server rendering so
the first response contains them. An unknown name renders the default slot and
sets `data-missing`, so a fallback SVG is always possible.

## Data-driven tabs

`<anga-tabs>` accepts tabs as markup **or** as data. The data form exists for
wrapper frameworks: Vue cannot forward a native `slot` attribute through a
component, so `Tabs` children would never reach the tab strip.

```html
<anga-tabs label="Account sections">
  <anga-tab-panel name="profile">…</anga-tab-panel>
  <anga-tab-panel name="billing">…</anga-tab-panel>
</anga-tabs>
```

```ts
tabs.tabs = [
  { value: "profile", label: "Profile" },
  { value: "billing", label: "Billing" },
  { value: "settings", label: "Settings", disabled: true },
];
```

The element still generates real `<anga-tab>` light-DOM children, so roving
focus, `aria-controls` and everything else stay the same.

## React

```tsx
import "@prastavna/anga/styles.css";
import { Combobox, Dialog, Input, Menu, MenuItem, Switch, TabPanel, Tabs, Tooltip } from "@prastavna/anga/react";

<Input label="Email" required onInput={(event) => console.log(event.detail.value)} />

<Tabs
  label="Account"
  value={tab}
  onChange={(event) => setTab(event.detail.value)}
  tabs={[
    { value: "profile", label: "Profile" },
    { value: "billing", label: "Billing" },
  ]}
>
  <TabPanel name="profile">…</TabPanel>
  <TabPanel name="billing">…</TabPanel>
</Tabs>

<Combobox label="City" options={cities} onChange={(event) => setCity(event.detail.value)} />

<Menu label="Actions" onSelect={(event) => run(event.detail.value)}>
  <button slot="trigger" type="button">Actions</button>
  <MenuItem value="rename">Rename</MenuItem>
  <MenuItem value="delete" disabled>Delete</MenuItem>
</Menu>

<Tooltip content="Restorable for 30 days">
  <button type="button">Archive rules</button>
</Tooltip>
```

## Vue

```vue
<script setup lang="ts">
import "@prastavna/anga/styles.css";
import { Combobox, Input, TabPanel, Tabs } from "@prastavna/anga/vue";
import { ref } from "vue";

const email = ref("");
const city = ref("");
const tab = ref("profile");
const tabs = [
  { value: "profile", label: "Profile" },
  { value: "billing", label: "Billing" },
];
const cities = [
  { value: "mumbai", label: "Mumbai" },
  { value: "kochi", label: "Kochi" },
];
</script>

<template>
  <Input v-model="email" label="Email" required />
  <Combobox v-model="city" label="City" :options="cities" />

  <!-- No raw <anga-tab slot="tab"> workaround: tabs are data. -->
  <Tabs v-model="tab" label="Account" :tabs="tabs">
    <TabPanel name="profile">…</TabPanel>
    <TabPanel name="billing">…</TabPanel>
  </Tabs>
</template>
```

## Forms

Every control is form-associated, and `anga-button` is a real submit/reset
button. For a form-level error summary, validate with the exported helper:

```html
<form id="settings" novalidate>
  <anga-input name="email" type="email" label="Work email" required></anga-input>
  <anga-checkbox-group id="topics" name="topics" label="Topics" required></anga-checkbox-group>
  <anga-error-summary id="summary" heading="Check these fields"></anga-error-summary>
  <anga-button type="submit">Save</anga-button>
</form>

<script type="module">
  import { validateForm } from "@prastavna/anga/web";

  const form = document.querySelector("#settings");
  const summary = document.querySelector("#summary");

  form.addEventListener("submit", async (event) => {
    const result = validateForm(form);
    summary.errors = result.errors;
    if (!result.valid) {
      event.preventDefault();
      await summary.updateComplete;
      summary.focus();
    }
  });
</script>
```

`novalidate` is deliberate: without it the browser blocks submission before the
handler can render the summary. The summary is an alert only while `errors` is
non-empty, and activating an entry focuses the control that failed.

## Components

| Element                                                      | Adapters                              | Status       |
| ------------------------------------------------------------ | ------------------------------------- | ------------ |
| `<anga-button>`                                              | `Button`                              | stable       |
| `<anga-input>`                                               | `Input`                               | stable       |
| `<anga-textarea>`                                            | `Textarea`                            | stable       |
| `<anga-select>`                                              | `Select`                              | stable       |
| `<anga-checkbox>`                                            | `Checkbox`                            | stable       |
| `<anga-checkbox-group>`                                      | `CheckboxGroup`                       | stable       |
| `<anga-radio-group>`                                         | `RadioGroup`                          | stable       |
| `<anga-switch>`                                              | `Switch`                              | stable       |
| `<anga-combobox>`                                            | `Combobox`                            | experimental |
| `<anga-tabs>` / `<anga-tab>` / `<anga-tab-panel>`            | `Tabs` / `Tab` / `TabPanel`           | stable       |
| `<anga-dialog>`                                              | `Dialog`                              | stable       |
| `<anga-menu>` / `<anga-menu-item>` / `<anga-menu-separator>` | `Menu` / `MenuItem` / `MenuSeparator` | experimental |
| `<anga-tooltip>`                                             | `Tooltip`                             | experimental |
| `<anga-error-summary>`                                       | `ErrorSummary`                        | stable       |
| `<anga-message-scroller>` / `<anga-message-item>`            | `MessageScroller` / `MessageItem`     | experimental |
| `<anga-message>`                                             | `Message`                             | experimental |
| `<anga-bubble>`                                              | `Bubble`                              | experimental |
| `<anga-marker>`                                              | `Marker`                              | experimental |
| `<anga-spinner>`                                             | `Spinner`                             | stable       |
| `<anga-prompt-input>`                                        | `PromptInput`                         | experimental |
| `<anga-attachment>`                                          | `Attachment`                          | experimental |
| `<anga-disclosure>`                                          | `Disclosure`                          | experimental |
| `<anga-progress>`                                            | `Progress`                            | experimental |
| `<anga-popover>`                                             | `Popover`                             | experimental |
| `<anga-code-block>`                                          | `CodeBlock`                           | experimental |
| `<anga-trace>` / `<anga-trace-item>`                         | `Trace` / `TraceItem`                 | experimental |

Every component's manifest (props, events, slots, parts, tokens, keyboard map)
is exported from `@prastavna/anga/web` as `manifests`. The generator reads the
same source, so the adapters cannot drift.

For smaller bundles, import a single component:

```ts
import { Input } from "@prastavna/anga/react/input";
import "@prastavna/anga/web/input";
```

Subpaths exist for `/vue/<component>` and `/web/<component>` as well; the
barrels (`/react`, `/vue`, `/web`) still register every element.

## Server rendering

Import element modules on the server without a DOM. For declarative shadow DOM,
render with the Lit SSR entry and hydrate with the client entry:

```ts
// server
import { html } from "lit";
import { renderToString } from "@prastavna/anga/ssr";

const markup = await renderToString(html`<anga-input label="Email" required></anga-input>`);
```

```ts
// browser, before the elements are used
import "@prastavna/anga/ssr-client";
```

`ssr-client` imports Lit's hydration support before the elements, so the server
shadow roots are reused instead of re-rendered. Nuxt and Astro recipes, plus the
current limits, are in [`docs/ssr.md`](../../docs/ssr.md).

## Theming — palettes and light/dark

The default palette is the Prastavna house style: one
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
| `--anga-color-danger` / `-danger-fg`                   | red / white      | invalid, destructive            |
| `--anga-color-ring`                                    | blue-slate       | focus ring                      |
| `--anga-color-gain` / `-loss` / `-pending` / `-carbon` | market colours   | figures, stamps                 |
| `--anga-radius-sm` / `-md` / `-lg` / `-pill`           | `0`              | corners and pills               |
| `--anga-border-width`                                  | `1px`            | control and surface borders     |
| `--anga-control-height`                                | `2.25rem`        | h-9 control scale               |
| `--anga-focus-ring-width` / `-color`                   | `3px` / ring@50% | focus treatment                 |

### Palettes

Three colour palettes ship as token files. Load them and pick one with the
`data-anga-palette` attribute:

```ts
import "@prastavna/anga/styles.css";
import "@prastavna/anga/palettes/neutral.css";
import "@prastavna/anga/palettes/vibrant.css";
import "@prastavna/anga/palettes/funky.css";
```

```html
<html data-anga-palette="vibrant">
```

- `neutral` — slate-blue ink on paper. The default.
- `vibrant` — indigo, emerald, amber, magenta and coral on clean paper.
- `funky` — riso pink, fluorescent ink and hard offset shadows.

A palette changes colour and surface treatment only; geometry, type and spacing
stay on the Morning Edition. Vibrant keeps its surfaces clean and spends colour
on actions, success, pending, carbon and danger. The attribute also works on a
subtree. To write your own, copy a palette's selector block and set the colour
tokens you care about; see [`docs/theming.md`](../../docs/theming.md) for the
contract and a worked example.

Two editorial utilities live outside the shadow roots:
`.anga-eyebrow` (11px uppercase, `0.12em` tracking) and `.anga-figure` (mono,
tabular numerals).

Dark mode follows `prefers-color-scheme`, and can be forced with `.dark` (the
shadcn convention) or `data-anga-theme="dark"`.

### Following an existing shadcn theme

If the app already owns its own shadcn theme, load the
bridge after the base stylesheet so the app's tokens win:

```css
@import "@prastavna/anga/styles.css";
@import "@prastavna/anga/themes/shadcn.css";
```

The bridge maps `--anga-*` to `--foreground`, `--card`, `--primary`, `--ring`,
`--border`, `--input`, `--muted-foreground`, `--destructive`, `--radius` and the
market colours, with Morning Edition fallbacks when a variable is missing.

## Localization

Dates, times and numbers use `Intl`. Interface strings that are not component
props come from a small message catalog:

```ts
import { configureMessages } from "@prastavna/anga/messages";

configureMessages({
  close: "Fermer",
  selectRow: "Sélectionner la ligne {index}",
  pageOf: "Page {page} sur {pages}",
});
```

`configureMessages` merges into the current catalog. `resetMessages()` restores
the English defaults. A per-instance prop or attribute still wins.

See `docs/localization.md` for the message list and RTL notes.

## Accessibility notes

- Form controls (`input`, `switch`, `combobox`) are form-associated custom
  elements: they submit, reset and validate inside a real `<form>`.
- Dialog uses native `<dialog>.showModal()` for the top layer, inert background
  and Escape. Focus cycling is implemented by ANGA, because a native modal dialog
  only traps focus inside its DOM subtree and slotted content lives in the light
  DOM. Focus returns to the trigger on close.
- Tabs implement roving tabindex, arrow keys, Home/End, RTL-aware direction and
  both automatic and manual activation.
- Combobox follows the ARIA 1.2 pattern: focus stays in the input,
  `aria-activedescendant` tracks the active option, Escape restores the selected
  label, and a disabled option is skipped. The options and listbox intentionally
  live in one shadow root.
- Menu moves real focus across light-DOM items, skips disabled items, supports
  Home/End, typeahead, Escape and outside-click dismissal. Tooltip opens on hover
  (with delay) and focus (immediately), extends the trigger's `aria-describedby`,
  and Escape dismisses it even while focus is elsewhere.
- `prefers-reduced-motion` and forced-colors are handled.
- Automated tests cover roles, state, ids and keyboard behaviour. **They do not
  prove screen-reader quality.** Manual NVDA + VoiceOver passes are a release gate
  for anything marked stable.
- Playwright runs the parts happy-dom cannot: form submission, the dialog focus
  trap, top-layer visibility/positioning, real keyboard events and hydration of
  server-rendered markup.

## Deferred / known limits

- Combobox is single-select; `multiple`, grouping and `aria-busy` loading are not
  implemented.
- Menu items are commands only: no checkbox/radio items or submenus yet.
- Tooltips take text, not rich slotted content.
- On the server, ARIA wiring that targets _slotted light-DOM children_ (tabs'
  `aria-selected`, menu-item roles before upgrade, tooltip `aria-describedby`) is
  applied on hydration. The declarative shadow DOM shell is valid, but the page
  is not fully wired until JS runs. See `docs/ssr.md`.
- Automated axe-core checks run in Chromium, Firefox and WebKit. Screenshot
  baselines run in Chromium only, so pixel output is not compared in Firefox or
  WebKit.
- Per-component code splitting: `@prastavna/anga/web` registers all elements.
- The composer does not upload files. `anga-prompt-input` reports `{ text, files }`
  and the app owns transport, upload progress and retry state.
- Trace, reasoning, tool, plan and the other agentic patterns remain
  compositions of the chat primitives, not elements.
