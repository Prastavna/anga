import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const root = fileURLToPath(new URL(".", import.meta.url));

/** GitHub Pages project sites live under `/<repo>/`; user sites under `/`. */
function normalizeBase(value: string | undefined): string {
  if (!value) return "/";
  const withLeading = value.startsWith("/") ? value : `/${value}`;
  return withLeading.endsWith("/") ? withLeading : `${withLeading}/`;
}

export default defineConfig({
  base: normalizeBase(process.env.ANGA_BASE_PATH),
  plugins: [tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        chat: resolve(root, "chat.html"),
        docs: resolve(root, "docs/index.html"),
      },
    },
  },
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
      {
        find: /^@prastavna\/anga\/tailwind\.css$/,
        replacement: `${root}../../packages/anga/src/styles/tailwind.css`,
      },
      {
        find: /^@prastavna\/anga\/palettes\/neutral\.css$/,
        replacement: `${root}../../packages/anga/src/styles/palettes/neutral.css`,
      },
      {
        find: /^@prastavna\/anga\/palettes\/ocean\.css$/,
        replacement: `${root}../../packages/anga/src/styles/palettes/ocean.css`,
      },
      {
        find: /^@prastavna\/anga\/palettes\/violet\.css$/,
        replacement: `${root}../../packages/anga/src/styles/palettes/violet.css`,
      },
      {
        find: /^@prastavna\/anga\/palettes\/funky\.css$/,
        replacement: `${root}../../packages/anga/src/styles/palettes/funky.css`,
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
