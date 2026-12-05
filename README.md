# ANGA

Accessible, framework-agnostic UI components. Web components first, with
generated React and Vue adapters.

```
packages/anga/       @prastavna/anga — components, adapters, tests
apps/playground/     vanilla demo, /docs reference pages and a11y surface
docs/adr/            architecture decisions
docs/ssr.md          Nuxt/Astro rendering recipe and limits
docs/theming.md      token contract and design-system presets
```

## Commands

```sh
pnpm install
pnpm gen             # regenerate React/Vue adapters from manifests
pnpm dev             # playground at http://localhost:5173
pnpm test            # web/React/Vue conformance + the Node SSR gate
pnpm test:e2e        # Chromium, Firefox and WebKit: a11y, top layer, hydration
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
to GitHub Pages on every push to `main` (and on manual dispatch).

1. In the repository, open **Settings → Pages** and set **Source** to
   **GitHub Actions**.
2. Push to `main`, or run the workflow manually.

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

A design system is the same idea applied to styling: a file of `--anga-*` custom
properties plus one attribute. Morning Edition is the default; `soft`, `compact`
and the riso-print `funky` ship as presets, and the playground can switch between
them live. Tailwind apps can load `@prastavna/anga/tailwind.css` to map the same
tokens into utilities, token-setting utilities and `::part()` variants. See
`docs/theming.md`.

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
