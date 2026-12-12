# ANGA

Accessible, framework-agnostic UI components. Web components first, with
generated React and Vue adapters.

```
packages/anga/       @prastavna/anga — components, adapters, tests
apps/playground/     vanilla demo, /docs reference pages and a11y surface
docs/adr/            architecture decisions
docs/ssr.md          Nuxt/Astro rendering recipe and limits
docs/theming.md      token contract, colour palettes and light/dark themes
```

## Commands

```sh
pnpm install
pnpm gen             # regenerate React/Vue adapters from manifests
pnpm dev             # playground at http://localhost:5173
pnpm test            # web/React/Vue conformance + the Node SSR gate
pnpm test:e2e        # Chromium, Firefox and WebKit: a11y, top layer, hydration; plus Chromium visual baselines
pnpm check           # lint, format and type check
pnpm build           # build the package
```

## Releasing

Versions and changelogs are managed with Changesets. Packages are published to
GitHub Packages (`https://npm.pkg.github.com`) by
`.github/workflows/release.yml`:

```sh
pnpm changeset          # describe the change
pnpm version-packages   # apply the version bump and changelog
pnpm release            # build and publish
```

Push the changeset; `.github/workflows/version.yml` opens (or updates) a
**Version Packages** pull request. Merging it bumps the version and changelog on
`main`, but does not publish.

Publishing is tag-driven: create a `v*` tag on the merge commit and push it. The
tag must match `packages/*/package.json`; `.github/workflows/release.yml` checks
that, runs the suite and publishes to GitHub Packages.

```sh
git tag v0.2.0
git push origin v0.2.0
```

A mismatched tag fails before anything is published. Publishing in CI uses the
workflow's `GITHUB_TOKEN` (`packages: write`), so there is no token secret to
configure.

To publish from your machine instead, export a GitHub token with
`write:packages` as `NODE_AUTH_TOKEN` and point npm at the registry once:

```ini
# ~/.npmrc
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Then `pnpm release`. The package's `publishConfig` already selects the GitHub
Packages registry.

## Deploying the playground

`.github/workflows/deploy-pages.yml` builds `apps/playground` and publishes it
to GitHub Pages on every push to `dev` (and on manual dispatch).

1. In the repository, open **Settings → Pages** and set **Source** to
   **GitHub Actions**.
2. Push to `dev`, or run the workflow manually.

The workflow asks `actions/configure-pages` for the site's `base_path` and
passes it to Vite, so it works for both project sites (`/<repo>/`) and
user/org sites (`/`). Local builds default to `/`.

## Reference pages

The playground also builds a documentation site at `/docs/`. Each component
page combines a live example and hand-written usage with reference tables
generated from the manifest: properties, events, slots, parts, tokens and the
keyboard contract. The same data drives the adapters and the conformance suite,
so the reference cannot drift from the implementation.

Routes are hash-based (`/docs/#/tabs`), which keeps deep links working on GitHub
Pages without a server rewrite rule.

## Design in one paragraph

A component is a custom element plus a manifest. The manifest declares props,
events, slots, parts, tokens and the keyboard contract. The generator turns the
manifest into React and Vue wrappers; the conformance suite runs the same
behavioural specs against all three. Adding a component means writing the element,
the manifest, one spec and one registry entry — the adapters, per-component
exports and contract checks follow.

A palette is the same idea applied to colour: a file of `--anga-*` custom
properties plus one attribute. Neutral is the default; the multi-hue `vibrant`
and riso-print `funky` ship as palettes, and light/dark is a separate
`data-anga-theme` toggle. The playground can switch both live. Tailwind apps can
load `@prastavna/anga/tailwind.css` to map the same tokens into utilities,
token-setting utilities and `::part()` variants. See `docs/theming.md`.

## Catalogue

Every element below is registered, tested against the same conformance suite and
exported from `/web`, `/react` and `/vue`, with a per-component subpath.

| Family                | Components                                                                                                                                                                                                                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation            | `card`, `badge`, `avatar`, `avatar-group`, `skeleton`, `separator`, `label`, `empty`, `item`, `kbd`, `prose`, `aspect-ratio`, `direction`, `descriptions`                                                                                                                                                               |
| Buttons and actions   | `button`, `button-group`, `split-button`, `toggle`, `toggle-group`                                                                                                                                                                                                                                                      |
| Forms                 | `input`, `input-group`, `input-otp`, `textarea`, `select`, `combobox`, `multi-select`, `checkbox`, `checkbox-group`, `radio-group`, `switch`, `slider`, `rating`, `number-input`, `time-input`, `masked-input`, `file-upload`, `color-picker`, `field`, `error-summary`, `calendar`, `date-picker`, `date-range-picker` |
| Overlays              | `dialog`, `alert-dialog`, `sheet`, `drawer`, `popover`, `tooltip`, `hover-card`, `context-menu`, `tour`                                                                                                                                                                                                                 |
| Menus and navigation  | `menu`, `menu-item`, `menu-label`, `menu-group`, `menu-separator`, `menubar`, `command`, `navigation-menu`, `navigation-menu-item`, `breadcrumb`, `pagination`, `stepper`                                                                                                                                               |
| Disclosure and layout | `tabs`, `tab`, `tab-panel`, `accordion`, `accordion-item`, `collapsible`, `disclosure`, `scroll-area`, `resizable`, `carousel`, `sidebar`, `infinite-scroll`                                                                                                                                                            |
| Feedback and status   | `alert`, `toast`, `toaster`, `spinner`, `progress`, `marker`, `timeline`                                                                                                                                                                                                                                                |
| Data display          | `table`, `data-table`, `tree`, `statistic`, `list`, `chart`, `pie-chart`, `scatter-chart`, `depth-chart`, `financial-chart`                                                                                                                                                                                             |
| AI surfaces           | `message`, `message-item`, `message-scroller`, `bubble`, `attachment`, `prompt-input`, `code-block`, `trace`, `trace-item`                                                                                                                                                                                              |

`anga-data-table` also supports loading and error states, server-side paging,
column visibility and resizing, a sticky first column and row virtualization.

The reference pages at `/docs/` are generated from the same manifests, so the
props, events, slots, parts, tokens and keyboard contract on a page cannot drift
from the implementation.

Per-component subpaths keep bundles small:

```ts
import { Input } from "@prastavna/anga/react/input";
import "@prastavna/anga/web/input";
```

The same pattern exists for `/vue/<component>` and `/web/<component>`; the
barrels (`/react`, `/vue`, `/web`) still register every element.

Start with `docs/adr/0001-architecture.md`, then
`packages/anga/src/web/input/element.ts` for the shape of a form control and
`packages/anga/src/web/tabs/tabs-element.ts` for a composite widget.
