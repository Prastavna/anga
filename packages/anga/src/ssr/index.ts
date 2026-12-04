/**
 * Server entry.
 *
 * Import this module from a server bundle (Nuxt server route, Astro frontmatter,
 * a plain Node handler) and render a Lit template to declarative shadow DOM:
 *
 * ```ts
 * import { html } from "lit";
 * import { renderToString } from "@prastavna/anga/ssr";
 *
 * const markup = await renderToString(html`<anga-input label="Email"></anga-input>`);
 * ```
 *
 * Element modules are side-effect free without a DOM, but Lit's Node build
 * provides the minimal shim the server renderer needs.
 */
import { renderThunked } from "@lit-labs/ssr";
import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
import type { TemplateResult } from "lit";

export * from "../web/index.ts";
export { manifests } from "../manifests.ts";

/** Render a Lit template to a string of declarative-shadow-DOM markup. */
export function renderToString(template: TemplateResult): Promise<string> {
  return collectResult(renderThunked(template));
}
