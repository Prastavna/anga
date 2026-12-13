# Theming ANGA

ANGA has one component set, three colour palettes and a light/dark theme. A
palette is a block of CSS custom properties — not a fork, not a build flag, and
not a second set of components.

Components render into shadow roots, but custom properties inherit across the
shadow boundary. Set `--anga-*` on `:root` (or on any ancestor) and every
element below it re-themes immediately. The markup, the ARIA and the keyboard
behaviour never change.

## The default: Neutral

```ts
import "@prastavna/anga/styles.css";
import "@prastavna/anga/web";
```

One printed sheet, ink on paper, hairline rules, stamps, mono figures and no
rounded corners. Neutral is the house palette: a slate-blue ink on white paper.
Type is Red Hat Display, Text and Mono; install the fonts once and the fallbacks
are already safe:

```sh
pnpm add @fontsource-variable/red-hat-display @fontsource-variable/red-hat-text @fontsource-variable/red-hat-mono
```

## Palettes

Three palettes ship in the box. Load the stylesheets once, then choose with an
attribute:

```ts
import "@prastavna/anga/styles.css";
import "@prastavna/anga/palettes/neutral.css";
import "@prastavna/anga/palettes/vibrant.css";
import "@prastavna/anga/palettes/funky.css";
```

```html
<html lang="en" data-anga-palette="vibrant">
```

| Attribute                                | Character                                                 |
| ---------------------------------------- | --------------------------------------------------------- |
| _(none)_ / `data-anga-palette="neutral"` | Slate-blue ink on paper. The default.                     |
| `data-anga-palette="vibrant"`            | Indigo, emerald, amber, magenta and coral on clean paper. |
| `data-anga-palette="funky"`              | Riso pink, fluorescent ink and hard offset shadows.       |

A palette changes colour and surface treatment only. Geometry, type and spacing
stay on the Morning Edition, so every palette has the same square corners and
control scale. Vibrant keeps surfaces near-white (near-black in dark mode) and
spends its colour on actions, success, pending, carbon and danger. Funky also
ships a hard shadow on popovers, dialogs and buttons through `--anga-shadow-*`
and `--anga-button-shadow`.

The attribute works on a subtree too, so one page can show two palettes:

```html
<section data-anga-palette="vibrant">
  <anga-input label="Colourful here"></anga-input>
</section>
```

### Switching at runtime

```ts
const root = document.documentElement;

root.dataset.angaPalette = "vibrant";
localStorage.setItem("anga-demo:palette", "vibrant");
```

There is nothing to rebuild or re-render. The playground's switcher at the top
of the page does exactly this: set the attribute, remember the choice, and update
the live description. A saved `ocean` or `violet` choice from an earlier build
resolves to `vibrant`, so an upgrade does not fall back to Neutral.

## Light and dark

Palette and theme are independent. `data-anga-theme` switches the ink and paper:

```html
<html lang="en" data-anga-palette="vibrant" data-anga-theme="dark">
```

- With no attribute, `prefers-color-scheme` decides.
- `data-anga-theme="light"` and `data-anga-theme="dark"` force one mode.
- `.dark` is the shadcn convention and works as an alias for the dark attribute.

The playground's sun/moon toggle follows the system setting until the reader
clicks it. After that the explicit choice is stored and wins over the system.

## Authoring a palette

Copy the smallest palette and change the colour tokens you care about. The
selectors have two forms so the palette wins over the base `:root` rules and can
also be scoped to a subtree.

```css
/*
 * Studio — one file, shipped as @your-scope/anga/palettes/studio.css.
 * Load it after @prastavna/anga/styles.css.
 */
:root[data-anga-palette="studio"],
[data-anga-palette="studio"] {
  --anga-color-fg: oklch(0.24 0.04 200);
  --anga-color-fg-muted: oklch(0.48 0.04 200);
  --anga-color-bg: oklch(0.985 0.008 195);
  --anga-color-bg-subtle: oklch(0.94 0.02 195);
  --anga-color-border: oklch(0.89 0.03 195);
  --anga-color-border-strong: oklch(0.82 0.045 200);
  --anga-color-track: oklch(0.82 0.045 200);
  --anga-color-accent: oklch(0.46 0.1 210);
  --anga-color-accent-fg: oklch(1 0 0);
  --anga-color-ring: oklch(0.55 0.09 210);
}
```

Add a dark block if you change the colours, following the selectors in the
shipped palettes:

```css
:root[data-anga-palette="studio"][data-anga-theme="dark"],
:root.dark[data-anga-palette="studio"],
[data-anga-palette="studio"][data-anga-theme="dark"],
.dark [data-anga-palette="studio"] {
  --anga-color-fg: oklch(0.94 0.02 195);
  --anga-color-bg: oklch(0.2 0.04 200);
  /* … */
}
```

```html
<html lang="en" data-anga-palette="studio">
```

That is the whole API. A palette is a CSS file plus one attribute.

## The token contract

These are the stable knobs. Components read them with baked-in fallbacks, so the
base stylesheet is optional, but the token names are the supported surface.

| Group   | Tokens                                                                                                                                                                                                                                                                                                                                              | Role                                                 |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Type    | `--anga-font-family`, `--anga-font-heading`, `--anga-font-mono`                                                                                                                                                                                                                                                                                     | Prose, headings and figures.                         |
|         | `--anga-font-size-xs`, `-sm`, `-md`, `-lg`                                                                                                                                                                                                                                                                                                          | 12 / 14 / 14 / 18px type scale.                      |
| Space   | `--anga-space-1` … `--anga-space-6`                                                                                                                                                                                                                                                                                                                 | Internal gaps and padding.                           |
| Shape   | `--anga-radius-sm`, `-md`, `-lg`, `-pill`, `--anga-border-width`                                                                                                                                                                                                                                                                                    | Corners, pills and border weight.                    |
| Control | `--anga-control-height`, `-sm`, `-lg`, `--anga-control-padding`                                                                                                                                                                                                                                                                                     | h-9 / h-8 / h-10 scale.                              |
| Icon    | `--anga-icon-size`, `--anga-icon-color`, `--anga-icon-stroke-width`                                                                                                                                                                                                                                                                                 | Icon box, colour and outline weight.                 |
| Motion  | `--anga-duration-fast`, `-medium`, `-slow`, `-slower`, `-pulse`, `--anga-ease-standard`, `-out`, `-in-out`, `-linear`                                                                                                                                                                                                                               | Shared timing for transitions and loops.             |
| Stack   | `--anga-z-base`, `-raised`, `-sticky`, `-dropdown`, `-overlay`, `-modal`, `-toast`, `-tooltip`                                                                                                                                                                                                                                                      | In-flow layers. Top-layer surfaces ignore these.     |
| Colour  | `--anga-color-fg`, `-fg-muted`, `--anga-color-bg`, `-bg-subtle`                                                                                                                                                                                                                                                                                     | Text and surfaces.                                   |
|         | `--anga-color-border`, `-border-strong`, `--anga-color-track`, `--anga-color-switch-thumb`                                                                                                                                                                                                                                                          | Rules, inputs and the switch.                        |
|         | `--anga-color-accent`, `-accent-fg`, `--anga-color-danger`, `-danger-fg`, `--anga-color-ring`                                                                                                                                                                                                                                                       | Actions, errors and focus.                           |
| Market  | `--anga-color-gain`, `-loss`, `-pending`, `-pending-fg`, `-carbon`                                                                                                                                                                                                                                                                                  | Figures, stamps and status.                          |
| Focus   | `--anga-focus-ring-width`, `-offset`, `-color`, `-danger`                                                                                                                                                                                                                                                                                           | Ring treatment.                                      |
| Surface | `--anga-backdrop`, `--anga-shadow-popover`, `--anga-shadow-dialog`, `--anga-button-shadow`                                                                                                                                                                                                                                                          | Overlays, shadows and the Funky button.              |
| Chart   | `--anga-chart-series-1` … `-6`, `--anga-chart-grid`, `--anga-chart-axis`, `--anga-chart-crosshair`, `--anga-chart-tooltip-bg`, `-fg`, `--anga-chart-bid`, `-ask`, `--anga-chart-up`, `-down`, `--anga-chart-volume`, `--anga-chart-level`, `--anga-chart-spread`, `--anga-chart-area-opacity`, `--anga-chart-line-width`, `--anga-chart-point-size` | Series colours, axes, tooltips and trading surfaces. |

Chart colour tokens read a palette fallback inside each element, so a subtree
palette still applies. Set an `--anga-chart-*` token on `:root` to override one
chart surface without changing the palette.

Components that need a one-off structural change expose `::part()`. Use tokens
first; parts are an escape hatch, not the palette. Menus, tooltips, the combobox
listbox and dialogs use the native top layer, so there is deliberately no
`z-index` token to coordinate.

## Rules of the road

- **Set tokens on an ancestor.** Custom properties inherit through shadow roots;
  component internals do not need selectors.
- **Test both modes.** Every palette must keep contrast under `.dark` /
  `data-anga-theme="dark"` and `prefers-color-scheme: dark`. If your palette
  changes colours, add the dark values explicitly.
- **Do not rely on a specific font.** The Red Hat family is bundled in the
  playground, not in the package; keep local fallbacks.
- **Do not style internal classes.** Theme with tokens; use parts for exceptions.
- **Respect motion.** Components honour `prefers-reduced-motion`; do the same in
  page-level CSS.
- **Forced colours win.** In Windows High Contrast, system colours take over and
  custom palettes are intentionally ignored.

### Forced colours

The shared base style gives native controls, focus rings, panels, tracks,
selected states and destructive text a system-colour baseline. Components that
carry state in a fill opt back into `Highlight` explicitly: switch, checkbox,
radio, rating stars, selected tabs, the current page, the active stepper, the
selected calendar day, tree checkboxes and the tree row selection. Chart lines
and areas use `CanvasText` with a contrasting stroke, and the chart legend
swatch keeps its series colour. Drag-and-drop drop markers switch to a
`Highlight` outline. The colour-picker swatch keeps its real colour because it
is content, not decoration.

The browser suite emulates `forcedColors: active` and checks these states
against the engine's resolved `Highlight`.

## Following an existing shadcn theme

If the app already owns its own shadcn theme, load the bridge after the base
stylesheet so the app's tokens win:

```css
@import "@prastavna/anga/styles.css";
@import "@prastavna/anga/themes/shadcn.css";
```

The bridge maps `--anga-*` to `--foreground`, `--card`, `--primary`, `--ring`,
`--border`, `--input`, `--muted-foreground`, `--destructive`, `--radius` and the
market colours, with Neutral fallbacks when a variable is missing. A palette
loaded afterwards overrides the bridge's colour tokens for the subtrees where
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
app markup follow the active palette and light/dark theme:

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
an arbitrary value when you want the theme geometry.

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

### Variants for the palette

The bridge adds variants for the states ANGA already exposes:

```html
<p class="anga-dark:text-muted-foreground">Dark theme only.</p>
<div class="anga-vibrant:border-2">Thick borders in the Vibrant palette.</div>
```

`anga-dark`, `anga-neutral`, `anga-vibrant` and `anga-funky` match the selectors
in `styles.css` and the palette files.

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

## Density

`data-anga-density="compact"` tightens the shared space scale and control
heights. It works on the root or on a subtree:

```html
<html lang="en" data-anga-density="compact">
  <section data-anga-density="compact">
    <anga-input label="Compact field"></anga-input>
  </section>
</html>
```

Explicit size props still win because they set the control-height variables on
the host. The default density is the unmarked state; there is no attribute to
opt back in inside a compact subtree other than resetting the variables.

## Print

The base stylesheet hides overlays, menus, toasts, the tour and skeletons in
print. Tables keep their header on each page, rows do not split, and cards and
charts avoid a page break inside them.

Components also print safely without the stylesheet: the shared base style
removes shadows and sets text to black. For a custom print sheet, target the
hosts:

```css
@media print {
  anga-sheet,
  anga-drawer,
  anga-toast {
    display: none !important;
  }
}
```

## Server rendering

Themes are plain CSS, so server-rendered declarative shadow DOM inherits the same
custom properties. Set `data-anga-palette` and `data-anga-theme` in the document
shell before hydration, exactly as you would for the default theme. The
components themselves do not care which palette is active. See
[`ssr.md`](./ssr.md).
