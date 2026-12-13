---
"@prastavna/anga": minor
---

Add `anga-icon`, a registry-backed icon primitive.

- Ships a core set of 43 icons from `@prastavna/icons`: actions, chevrons,
  arrows, calendar, clock, files, player, status, navigation and common
  affordances.
- Decorative by default (`aria-hidden`), with `label` for a standalone
  `role="img"` icon. The inner SVG is always hidden, so a labelled parent does
  not announce twice.
- `size` (`sm | md | lg | xl`), `variant` (`outline | filled`, with outline
  fallback), `mirror` for RTL directional icons, and `--anga-icon-*` tokens.
- A filled icon registered from `@prastavna/icons` is also indexed by its
  stable name, so `registerIcons({ star, starFilled })` resolves
  `variant="filled"` without a hand-written `-filled` key.
- Consumers register more icons with `registerIcon()` or `registerIcons()` from
  `@prastavna/anga/icons`. A function from `@prastavna/icons` is accepted
  directly because it exposes structured `nodes`.
- The default slot accepts a custom inline SVG when a name is empty or missing.
  An unknown name sets `data-missing` and still renders the fallback.
- Common control glyphs now render through `iconTemplate`: chevrons, checks,
  close buttons, plus/minus, search and status icons share one path source.
- SSR-safe: icons render from plain nodes, never `innerHTML`, so declarative
  shadow DOM and Trusted Types stay intact.
- Add `@prastavna/icons` 0.1.0 as a dependency for the core icon data.
