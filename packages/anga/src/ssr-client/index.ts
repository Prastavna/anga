/**
 * Client entry for pages that were server-rendered with `@prastavna/anga/ssr`.
 *
 * Import this *instead of* `@prastavna/anga/web`. The hydration-support import
 * must run before Lit is evaluated, so that upgraded elements reuse the
 * declarative shadow root instead of re-rendering it.
 */
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";

export * from "../web/index.ts";
