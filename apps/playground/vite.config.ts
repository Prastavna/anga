import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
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
  fmt: {},
  lint: { options: { typeAware: true, typeCheck: true } },
});
