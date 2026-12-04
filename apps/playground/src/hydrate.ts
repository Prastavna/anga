/**
 * Client entry for the hydration fixture.
 *
 * Importing the hydration support before Lit (via the elements) lets upgraded
 * elements reuse the declarative shadow root produced by `@prastavna/anga/ssr`
 * instead of re-rendering it.
 */
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import "@prastavna/anga/web";
