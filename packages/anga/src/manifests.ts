import { adapters } from "./registry.ts";

/** Every documented element, in display order. Derived from the adapter registry. */
export const manifests = adapters.map((entry) => entry.manifest);

export type { ComponentManifest } from "./core/manifest.ts";
export { defineManifest } from "./core/manifest.ts";
