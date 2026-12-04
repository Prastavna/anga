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

Funky's stylesheet themes the components only. The playground adds its own
page-level chrome for that option — the dot grid, rotated stamp and hard-shadow
buttons — with `[data-anga-style="funky"]` selectors in `demo.css`. That is demo
code, not part of the package; copy the idea if you want the page to join in.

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

| Group   | Tokens                                                                                        | Role                              |
| ------- | --------------------------------------------------------------------------------------------- | --------------------------------- |
| Type    | `--anga-font-family`, `--anga-font-heading`, `--anga-font-mono`                               | Prose, headings and figures.      |
|         | `--anga-font-size-xs`, `-sm`, `-md`, `-lg`                                                    | 12 / 14 / 14 / 18px type scale.   |
| Space   | `--anga-space-1` … `--anga-space-6`                                                           | Internal gaps and padding.        |
| Shape   | `--anga-radius-sm`, `-md`, `-lg`, `-pill`, `--anga-border-width`                              | Corners, pills and border weight. |
| Control | `--anga-control-height`, `-sm`, `-lg`, `--anga-control-padding`                               | h-9 / h-8 / h-10 scale.           |
| Colour  | `--anga-color-fg`, `-fg-muted`, `--anga-color-bg`, `-bg-subtle`                               | Text and surfaces.                |
|         | `--anga-color-border`, `-border-strong`, `--anga-color-track`, `--anga-color-switch-thumb`    | Rules, inputs and the switch.     |
|         | `--anga-color-accent`, `-accent-fg`, `--anga-color-danger`, `-danger-fg`, `--anga-color-ring` | Actions, errors and focus.        |
| Market  | `--anga-color-gain`, `-loss`, `-pending`, `-pending-fg`, `-carbon`                            | Figures, stamps and status.       |
| Focus   | `--anga-focus-ring-width`, `-offset`, `-color`, `-danger`                                     | Ring treatment.                   |
| Surface | `--anga-backdrop`, `--anga-shadow-popover`, `--anga-shadow-dialog`, `--anga-z-modal`          | Overlays and stacking.            |

Components that need a one-off structural change expose `::part()`. Use tokens
first; parts are an escape hatch, not the design system.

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

If the app already owns its theme (nivesh.trade and other shadcn apps), load the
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

## Server rendering

Themes are plain CSS, so server-rendered declarative shadow DOM inherits the same
custom properties. Set `data-anga-style` in the document shell before hydration,
exactly as you would for the default theme. The components themselves do not
care which design system is active. See [`ssr.md`](./ssr.md).
