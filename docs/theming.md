# Theming ANGA

ANGA has one component set and several design systems. A design system is a
block of CSS custom properties — not a fork, not a build flag, and not a second
set of components.

Components render into shadow roots, but custom properties inherit across the
shadow boundary. Set `--anga-*` on `:root` (or on any ancestor) and every
element below it re-themes immediately. The markup, the ARIA and the keyboard
behaviour never change.

## The default: The Morning Edition

```ts
import "@prastavna/anga/styles.css";
import "@prastavna/anga/web";
```

One printed sheet, ink on paper, hairline rules, stamps, mono figures and no
rounded corners. Type is Red Hat Display, Text and Mono; install the fonts once
and the fallbacks are already safe:

```sh
pnpm add @fontsource-variable/red-hat-display @fontsource-variable/red-hat-text @fontsource-variable/red-hat-mono
```

## Presets

Three presets ship in the box. Load the stylesheet once, then choose with an
attribute:

```ts
import "@prastavna/anga/styles.css";
import "@prastavna/anga/themes/soft.css";
import "@prastavna/anga/themes/compact.css";
import "@prastavna/anga/themes/funky.css";
```

```html
<html lang="en" data-anga-style="funky">
```

| Attribute                              | Character                                                                  |
| -------------------------------------- | -------------------------------------------------------------------------- |
| _(none)_ / `data-anga-style="morning"` | Square corners, editorial type, roomy controls. The default.               |
| `data-anga-style="soft"`               | 12px corners, pill switches, taller controls, softer popover shadows.      |
| `data-anga-style="compact"`            | 4px corners, 32px controls, tighter type and spacing for dense dashboards. |
| `data-anga-style="funky"`              | Riso-print: fluorescent pink, 2px ink borders, 20px corners, hard shadows. |

The attribute works on a subtree too, so one page can show two design systems:

```html
<section data-anga-style="soft">
  <anga-input label="Rounded here"></anga-input>
</section>
```

Soft and Compact are geometry and type only. Funky also replaces the colour
tokens and carries a matching dark palette, so it demonstrates the full range:
same components, different design language. Every preset still works with the
Night edition and the market semantics.

Funky's stylesheet themes the components, including the hard offset shadow on
`anga-button` through `--anga-button-shadow`. The playground adds its own
page-level chrome for that option — the dot grid, rotated stamp and page-level
hard shadows — with `[data-anga-style="funky"]` selectors in `app.css`. That is
demo code, not part of the package; copy the idea if you want the page to join in.

### Switching at runtime

```ts
const root = document.documentElement;

root.dataset.angaStyle = "soft";
localStorage.setItem("design-system", "soft");
```

There is nothing to rebuild or re-render. The playground's switcher at the top
of the page does exactly this: set the attribute, remember the choice, and update
the live description.

## Authoring a design system

Copy the smallest preset and change the values you care about. The selectors
have two forms so the preset wins over the base `:root` rules and can also be
scoped to a subtree.

```css
/*
 * Studio — one file, shipped as @your-scope/anga-themes/studio.css.
 * Load it after @prastavna/anga/styles.css.
 */
:root[data-anga-style="studio"],
[data-anga-style="studio"] {
  /* Shape */
  --anga-radius-sm: 0.25rem;
  --anga-radius-md: 0.5rem;
  --anga-radius-lg: 0.75rem;
  --anga-radius-pill: 999px;
  --anga-border-width: 1px;

  /* Density */
  --anga-control-height: 2.75rem;
  --anga-control-height-sm: 2.25rem;
  --anga-control-height-lg: 3rem;
  --anga-control-padding: 0.875rem;

  /* Type */
  --anga-font-heading: "Red Hat Display Variable", "Helvetica Neue", Arial, sans-serif;

  /* Colour — add a dark variant if you change these. */
  --anga-color-accent: oklch(0.46 0.1 210);
  --anga-color-accent-fg: oklch(1 0 0);
}
```

```html
<html lang="en" data-anga-style="studio">
```

That is the whole API. A design system is a CSS file plus one attribute.

## The token contract

These are the stable knobs. Components read them with baked-in fallbacks, so the
base stylesheet is optional, but the token names are the supported surface.

| Group   | Tokens                                                                                        | Role                                    |
| ------- | --------------------------------------------------------------------------------------------- | --------------------------------------- |
| Type    | `--anga-font-family`, `--anga-font-heading`, `--anga-font-mono`                               | Prose, headings and figures.            |
|         | `--anga-font-size-xs`, `-sm`, `-md`, `-lg`                                                    | 12 / 14 / 14 / 18px type scale.         |
| Space   | `--anga-space-1` … `--anga-space-6`                                                           | Internal gaps and padding.              |
| Shape   | `--anga-radius-sm`, `-md`, `-lg`, `-pill`, `--anga-border-width`                              | Corners, pills and border weight.       |
| Control | `--anga-control-height`, `-sm`, `-lg`, `--anga-control-padding`                               | h-9 / h-8 / h-10 scale.                 |
| Colour  | `--anga-color-fg`, `-fg-muted`, `--anga-color-bg`, `-bg-subtle`                               | Text and surfaces.                      |
|         | `--anga-color-border`, `-border-strong`, `--anga-color-track`, `--anga-color-switch-thumb`    | Rules, inputs and the switch.           |
|         | `--anga-color-accent`, `-accent-fg`, `--anga-color-danger`, `-danger-fg`, `--anga-color-ring` | Actions, errors and focus.              |
| Market  | `--anga-color-gain`, `-loss`, `-pending`, `-pending-fg`, `-carbon`                            | Figures, stamps and status.             |
| Focus   | `--anga-focus-ring-width`, `-offset`, `-color`, `-danger`                                     | Ring treatment.                         |
| Surface | `--anga-backdrop`, `--anga-shadow-popover`, `--anga-shadow-dialog`, `--anga-button-shadow`    | Overlays, shadows and the Funky button. |

Components that need a one-off structural change expose `::part()`. Use tokens
first; parts are an escape hatch, not the design system. Menus, tooltips, the
combobox listbox and dialogs use the native top layer, so there is deliberately
no `z-index` token to coordinate.

## Rules of the road

- **Set tokens on an ancestor.** Custom properties inherit through shadow roots;
  component internals do not need selectors.
- **Test both modes.** Every preset must keep contrast under `.dark` /
  `data-anga-theme="dark"` and `prefers-color-scheme: dark`. If your theme changes
  colours, add the dark values explicitly.
- **Do not rely on a specific font.** The Red Hat family is bundled in the
  playground, not in the package; keep local fallbacks.
- **Do not style internal classes.** Theme with tokens; use parts for exceptions.
- **Respect motion.** Components honour `prefers-reduced-motion`; do the same in
  page-level CSS.
- **Forced colours win.** In Windows High Contrast, system colours take over and
  custom palettes are intentionally ignored.

## Following an existing shadcn theme

If the app already owns its own shadcn theme, load the
bridge after the base stylesheet so the app's tokens win:

```css
@import "@prastavna/anga/styles.css";
@import "@prastavna/anga/themes/shadcn.css";
```

The bridge maps `--anga-*` to `--foreground`, `--card`, `--primary`, `--ring`,
`--border`, `--input`, `--muted-foreground`, `--destructive`, `--radius` and the
market colours, with Morning Edition fallbacks when a variable is missing. A
preset loaded afterwards overrides the bridge's geometry for the subtrees where
its attribute is set.

## Styling with Tailwind

ANGA renders into shadow roots, so a Tailwind class on `<anga-input>` cannot
reach the component's internals. What Tailwind can style is:

1. **Your own markup** — page chrome, layout, and everything you slot into a
   component. Slot content is light DOM, so it is ordinary Tailwind.
2. **The token layer** — `--anga-*` inheritance crosses the shadow boundary.
   Set a token on an ancestor or on the host and the component re-themes.
3. **`::part()`** — the structural escape hatch, targetable with an arbitrary
   variant.

The package ships an optional bridge, `@prastavna/anga/tailwind.css`. Import it
after Tailwind and after the ANGA stylesheet:

```css
@import "tailwindcss";
@import "@prastavna/anga/styles.css";
@import "@prastavna/anga/tailwind.css";
```

The bridge maps the token contract into Tailwind's theme, so page chrome and
app markup follow the active design system and day/night edition:

| Utility                                         | Token(s)                                         |
| ----------------------------------------------- | ------------------------------------------------ |
| `bg-background`, `text-foreground`              | `--anga-color-bg`, `--anga-color-fg`             |
| `bg-muted`, `text-muted-foreground`             | `--anga-color-bg-subtle`, `-fg-muted`            |
| `bg-primary`, `text-primary-foreground`         | `--anga-color-accent`, `-accent-fg`              |
| `bg-destructive`, `text-destructive-foreground` | `--anga-color-danger`, `-danger-fg`              |
| `border-border`, `border-input`, `outline-ring` | `--anga-color-border`, `-border-strong`, `-ring` |
| `text-gain`, `text-loss`, `text-pending`        | market semantics                                 |
| `font-sans`, `font-heading`, `font-mono`        | `--anga-font-*`                                  |
| `text-xs` … `text-lg`                           | `--anga-font-size-*`                             |
| `h-control`, `h-control-sm`, `h-control-lg`     | `--anga-control-height*`                         |
| `rounded-anga-sm`, `-md`, `-lg`, `-pill`        | `--anga-radius-*`                                |

The stock `rounded-*` scale is deliberately left alone; use `rounded-anga-*` or
an arbitrary value when you want the preset geometry.

### Re-theming components

Set tokens on an ancestor with an arbitrary property or a token utility you
define yourself:

```css
/* app.css — one utility per intent, reusable on any subtree or host. */
@utility anga-brand {
  --anga-color-accent: oklch(0.55 0.18 250);
  --anga-color-accent-fg: oklch(1 0 0);
  --anga-color-border-strong: oklch(0.62 0.12 250);
}
```

```html
<section class="anga-brand">
  <anga-input label="Follows the brand"></anga-input>
</section>
```

A one-off needs no CSS:

```html
<anga-input
  class="[--anga-control-height:3rem] [--anga-radius-md:0.75rem]"
  label="Taller and rounder"
/>
```

Inside an arbitrary value, reference `--anga-*` directly. The bridge uses
`@theme inline` so the utilities keep the token reference at the element, which
is what lets a themed subtree re-theme its components.

### `::part()` with Tailwind

Every documented part can be targeted with an arbitrary variant:

```html
<anga-dialog class="[&::part(surface)]:rounded-2xl [&::part(surface)]:shadow-xl" />
<anga-menu class="[&::part(panel)]:min-w-64" />
```

Parts can only set properties on the part itself — no descendant selectors —
and browser support for pseudo-classes after `::part()` varies. Prefer tokens;
treat parts as the exception, as in the [Rules of the road](#rules-of-the-road).

### Variants for the design system

The bridge adds variants for the states ANGA already exposes:

```html
<p class="anga-dark:text-muted-foreground">Night edition only.</p>
<div class="anga-funky:border-2">Thick borders in the Funky preset.</div>
```

`anga-dark`, `anga-morning`, `anga-soft`, `anga-compact` and `anga-funky` match
the selectors in `styles.css` and the preset files.

### What not to do

- Do not compile Tailwind into the shadow roots or import preflight inside them.
  Internals stay in Lit CSS; the utility layer is for the document.
- Do not add a class-passthrough prop to a component. Class names are not a
  versionable API; tokens and parts are.
- Do not style `--anga-*` internals by guessing. The table above is the whole
  supported surface.

The playground (`apps/playground`) is the reference: its page chrome is written
with Tailwind, and Section 06 exercises token utilities, arbitrary properties,
slotted utilities and a `::part()` override on the real components.

## Server rendering

Themes are plain CSS, so server-rendered declarative shadow DOM inherits the same
custom properties. Set `data-anga-style` in the document shell before hydration,
exactly as you would for the default theme. The components themselves do not
care which design system is active. See [`ssr.md`](./ssr.md).
