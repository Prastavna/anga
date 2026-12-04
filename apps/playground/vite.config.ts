import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    // The hydration fixture loads Lit's SSR client support from the
    // playground, while the elements resolve Lit from the package. Force one
    // copy or hydration support patches the wrong class.
    dedupe: ["lit", "lit-html", "lit-element", "@lit/reactive-element"],
    alias: [
      {
        find: /^@prastavna\/anga\/web$/,
        replacement: `${root}../../packages/anga/src/web/index.ts`,
      },
      {
        find: /^@prastavna\/anga\/styles\.css$/,
        replacement: `${root}../../packages/anga/src/styles/anga.css`,
      },
    ],
  },
  optimizeDeps: {
    // Prebundling any Lit module inlines a copy, which Lit reports as a second
    // version. Serve them as source so `dedupe` produces one instance.
    exclude: [
      "lit",
      "lit-html",
      "lit-element",
      "@lit/reactive-element",
      "@lit-labs/ssr-client/lit-element-hydrate-support.js",
    ],
  },
  fmt: {},
  lint: { options: { typeAware: true, typeCheck: true } },
});
