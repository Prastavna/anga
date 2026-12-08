import { manifests, type ComponentManifest } from "@prastavna/anga/web";

import { pages, type DocsExample, type DocsPage, type Overview } from "./content.ts";
import { families } from "./families.ts";

const manifestMap = new Map<string, ComponentManifest>(
  manifests.map((manifest) => [manifest.tag, manifest]),
);

const pageMap = new Map<string, DocsPage>(pages.map((page) => [page.slug, page]));

// The catalogue is the single source of truth for grouping. Fail loudly if a
// page is missing from it, listed twice, or has drifted from the reference page.
const groupedSlugs = new Set<string>();
for (const family of families) {
  for (const item of family.items) {
    if (groupedSlugs.has(item.slug)) {
      throw new Error(`Page "${item.slug}" is listed in more than one family`);
    }
    groupedSlugs.add(item.slug);

    const page = pageMap.get(item.slug);
    if (!page) throw new Error(`Family "${family.name}" lists unknown page "${item.slug}"`);
    if (page.title !== item.title) {
      throw new Error(
        `Family "${family.name}" calls "${item.slug}" "${item.title}", not "${page.title}"`,
      );
    }
  }
}

const ungrouped = pages.filter((page) => !groupedSlugs.has(page.slug)).map((page) => page.slug);
if (ungrouped.length > 0) {
  throw new Error(`Reference pages missing from the catalogue: ${ungrouped.join(", ")}`);
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Escape, then turn `backticks` into inline code. */
export function inline(value: string): string {
  return escapeHtml(value).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function table(headers: string[], rows: string[][]): string {
  const head = headers.map((header) => `<th scope="col">${escapeHtml(header)}</th>`).join("");
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("");
  return `<div class="docs-table-wrap"><table class="docs-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function muted(value: string): string {
  return `<span class="docs-muted">${value}</span>`;
}

function code(value: string): string {
  return `<code>${escapeHtml(value)}</code>`;
}

function renderExample(example: DocsExample, open: boolean): string {
  return `<details class="docs-details"${open ? " open" : ""}>
  <summary>
    <span>${escapeHtml(example.framework)}</span>
    <span class="docs-lang">${escapeHtml(example.language)}</span>
  </summary>
  <pre class="docs-code"><code>${escapeHtml(example.code)}</code></pre>
</details>`;
}

function renderProps(manifest: ComponentManifest): string {
  if (manifest.props.length === 0) return "";

  const rows = manifest.props.map((prop) => {
    const name = `${code(prop.name)}${prop.model ? ` <span class="docs-tag">v-model</span>` : ""}`;
    const attribute =
      prop.attribute === false
        ? muted("property only")
        : `${code(typeof prop.attribute === "string" ? prop.attribute : prop.name)}${
            prop.reflect ? ` <span class="docs-tag">reflects</span>` : ""
          }`;
    const fallback = prop.default === undefined ? muted("—") : code(String(prop.default));

    return [
      name,
      `<span class="docs-type">${escapeHtml(prop.type)}</span>`,
      attribute,
      fallback,
      inline(prop.description),
    ];
  });

  return `<h4>Properties</h4>${table(
    ["Property", "Type", "Attribute", "Default", "Description"],
    rows,
  )}`;
}

function renderEvents(manifest: ComponentManifest): string {
  if (manifest.events.length === 0) return "";

  const rows = manifest.events.map((event) => [
    `${code(event.name)}${event.native ? ` <span class="docs-tag">native</span>` : ""}`,
    code(event.react),
    event.detail ? code(event.detail) : muted("—"),
    inline(event.description),
  ]);

  return `<h4>Events</h4>${table(["Event", "React prop", "Detail", "Description"], rows)}`;
}

function renderSlots(manifest: ComponentManifest): string {
  if (manifest.slots.length === 0) return "";

  const rows = manifest.slots.map((slot) => [
    slot.name === "" ? muted("default") : code(slot.name),
    inline(slot.description),
  ]);

  return `<h4>Slots</h4>${table(["Slot", "Description"], rows)}`;
}

function renderParts(manifest: ComponentManifest): string {
  if (manifest.parts.length === 0) return "";

  const rows = manifest.parts.map((part) => [code(part.name), inline(part.description)]);
  return `<h4>CSS parts</h4>${table(["Part", "Description"], rows)}`;
}

function renderTokens(manifest: ComponentManifest): string {
  if (manifest.tokens.length === 0) return "";

  const rows = manifest.tokens.map((token) => [code(token.name), inline(token.description)]);
  return `<h4>Tokens</h4>${table(["Token", "Description"], rows)}`;
}

function renderA11y(manifest: ComponentManifest): string {
  const aria =
    manifest.a11y.aria.length === 0
      ? muted("None")
      : `<span class="docs-chips">${manifest.a11y.aria
          .map((attribute) => `<code>${escapeHtml(attribute)}</code>`)
          .join("")}</span>`;

  const keyboard =
    manifest.a11y.keyboard.length === 0
      ? muted("No keyboard contract.")
      : table(
          ["Keys", "Action"],
          manifest.a11y.keyboard.map((key) => [code(key.keys), inline(key.action)]),
        );

  const notes =
    manifest.a11y.notes && manifest.a11y.notes.length > 0
      ? `<h5>Notes</h5><ul class="docs-list">${manifest.a11y.notes
          .map((note) => `<li>${inline(note)}</li>`)
          .join("")}</ul>`
      : "";

  return `<h4>Accessibility</h4>
<dl class="docs-facts">
  <div><dt>Role</dt><dd>${code(manifest.a11y.role)}</dd></div>
  <div><dt>ARIA</dt><dd>${aria}</dd></div>
</dl>
<h5>Keyboard</h5>
${keyboard}
${notes}`;
}

function renderEntries(manifest: ComponentManifest): string {
  const slug = manifest.tag.replace(/^anga-/, "");
  const entry = (surface: string, path: string) =>
    `<span class="docs-entry"><span>${escapeHtml(surface)}</span>${code(path)}</span>`;

  return `<div class="docs-entries">
    ${entry("Web", `@prastavna/anga/web/${slug}`)}
    ${entry("React", `@prastavna/anga/react/${slug}`)}
    ${entry("Vue", `@prastavna/anga/vue/${slug}`)}
  </div>`;
}

function renderReference(manifest: ComponentManifest): string {
  return `<section class="docs-ref">
  <div class="docs-ref__head">
    <h3>${escapeHtml(manifest.name)} ${code(`<${manifest.tag}>`)}</h3>
    <span class="docs-pill${manifest.status === "experimental" ? " docs-pill--experimental" : ""}">${
      manifest.status
    }</span>
  </div>
  <p>${inline(manifest.summary)}</p>
  ${renderEntries(manifest)}
  ${renderProps(manifest)}
  ${renderEvents(manifest)}
  ${renderSlots(manifest)}
  ${renderParts(manifest)}
  ${renderTokens(manifest)}
  ${renderA11y(manifest)}
</section>`;
}

export function renderPage(page: DocsPage): string {
  const primary = manifestMap.get(page.manifests[0]);
  if (!primary) throw new Error(`Unknown manifest for docs page "${page.slug}"`);

  const refs = page.manifests
    .map((tag) => manifestMap.get(tag))
    .filter((manifest): manifest is ComponentManifest => manifest !== undefined)
    .map(renderReference)
    .join("");

  const examples = page.examples
    .map((example, index) => renderExample(example, index === 0))
    .join("");

  return `<article class="docs-page">
  <p class="anga-eyebrow">Component · ${primary.status}${
    primary.formAssociated ? " · form-associated" : ""
  }</p>
  <h1>${escapeHtml(page.title)}</h1>
  <p class="docs-lede">${inline(page.lede)}</p>
  <div class="docs-meta">
    <span class="docs-meta__item">Element ${code(`<${primary.tag}>`)}</span>
    ${
      page.manifests.length > 1
        ? `<span class="docs-meta__item">${page.manifests.length} elements</span>`
        : ""
    }
  </div>

  <div class="docs-intro">${page.intro.map((paragraph) => `<p>${inline(paragraph)}</p>`).join("")}</div>
  ${
    page.notes && page.notes.length > 0
      ? page.notes
          .map(
            (note) =>
              `<div class="docs-note"><strong>${inline(note.title)}</strong><span>${inline(
                note.body,
              )}</span></div>`,
          )
          .join("")
      : ""
  }

  ${
    page.demo
      ? `<section class="docs-section">
    <h2>Live</h2>
    <div class="docs-demo">${page.demo}</div>
  </section>`
      : ""
  }

  <section class="docs-section">
    <h2>Usage</h2>
    <p class="docs-muted">One element, three entry points. Pick the adapter that matches the app.</p>
    <div class="docs-examples">${examples}</div>
  </section>

  ${
    page.tailwind
      ? `<section class="docs-section">
    <h2>Tailwind</h2>
    <p>Set <code>--anga-*</code> tokens on the host with arbitrary properties; they inherit into the shadow root. Structural changes use <code>::part()</code> through an arbitrary variant.</p>
    <div class="docs-tailwind">
      ${page.tailwind.demo ? `<div class="docs-demo">${page.tailwind.demo}</div>` : ""}
      <pre class="docs-code"><code>${escapeHtml(page.tailwind.code)}</code></pre>
      ${page.tailwind.note ? `<p class="docs-muted">${inline(page.tailwind.note)}</p>` : ""}
    </div>
  </section>`
      : ""
  }

  <section class="docs-section">
    <h2>Reference</h2>
    <p class="docs-muted">Generated from the component manifests — the same data the adapters and conformance suite use.</p>
    ${refs}
  </section>
</article>`;
}

function renderCard(page: DocsPage): string {
  const manifest = manifestMap.get(page.manifests[0]);
  if (!manifest) return "";
  return `<a class="docs-card" href="#/${page.slug}">
        <span class="docs-card__head">
          <span class="docs-card__name">${escapeHtml(page.title)}</span>
          <span class="docs-card__tag">${escapeHtml(page.manifests[0])}</span>
        </span>
        <span class="docs-card__summary">${inline(page.lede)}</span>
      </a>`;
}

function renderFamilies(): string {
  return families
    .map((family) => {
      const cards = family.items
        .map((item) => pageMap.get(item.slug))
        .filter((page): page is DocsPage => page !== undefined)
        .map(renderCard)
        .join("");

      return `<section class="docs-family">
        <div class="docs-family__head">
          <h3>${escapeHtml(family.name)}</h3>
          <span class="docs-family__blurb">${escapeHtml(family.blurb)}</span>
        </div>
        <div class="docs-cards">${cards}</div>
      </section>`;
    })
    .join("");
}

export function renderOverview(overview: Overview): string {
  const starts = overview.starts
    .map((example, index) => renderExample(example, index === 0))
    .join("");

  return `<article class="docs-page">
  <p class="anga-eyebrow">Documentation</p>
  <h1>Build with ANGA</h1>
  <p class="docs-lede">Accessible components that are web components first, with React and Vue generated from the same manifests.</p>

  <div class="docs-intro">${overview.intro
    .map((paragraph) => `<p>${inline(paragraph)}</p>`)
    .join("")}</div>

  <section class="docs-section">
    <h2>Install</h2>
    <pre class="docs-code"><code>${escapeHtml(overview.install)}</code></pre>
    <p class="docs-muted">Every element is registered by the barrel. Per-component entries keep a bundle small.</p>
    <div class="docs-examples">${starts}</div>
  </section>

  <section class="docs-section">
    <h2>Theming</h2>
    <p>${inline(overview.themingNote)}</p>
    <pre class="docs-code"><code>${escapeHtml(overview.theming)}</code></pre>
  </section>

  <section class="docs-section">
    <h2>Tailwind</h2>
    <p>${inline(overview.tailwindNote)}</p>
    <pre class="docs-code"><code>${escapeHtml(overview.tailwind)}</code></pre>
  </section>

  <section class="docs-section">
    <h2>Components</h2>
    <p class="docs-muted">Grouped by family. Every entry has a live example and a manifest-backed reference.</p>
    ${renderFamilies()}
  </section>
</article>`;
}

export function renderNav(): string {
  const groups = families
    .map((family) => {
      const links = family.items
        .map((item) => {
          const page = pageMap.get(item.slug);
          if (!page) return "";
          return `<a href="#/${page.slug}" data-doc-link="${page.slug}">${escapeHtml(
            page.title,
          )}</a>`;
        })
        .join("");

      return `<p class="anga-eyebrow">${escapeHtml(family.name)}</p>${links}`;
    })
    .join("");

  return `<p class="anga-eyebrow">Start</p>
<a href="#/overview" data-doc-link="overview">Overview</a>
${groups}`;
}

export function renderNotFound(): string {
  return `<article class="docs-page">
  <p class="anga-eyebrow">Not found</p>
  <h1>That page does not exist.</h1>
  <p class="docs-lede">Pick a component from the sidebar, or start with the <a href="#/overview">overview</a>.</p>
</article>`;
}
