import { defineConfig } from "vite-plus";

export default defineConfig({
  // @lit/react ships a node condition that skips property assignment (it is
  // meant for SSR). Tests run through Vite's SSR pipeline, so pin the browser
  // condition or every React prop silently disappears.
  resolve: {
    conditions: ["browser", "development", "module"],
  },
  ssr: {
    resolve: {
      conditions: ["browser", "development", "module"],
    },
  },
  pack: {
    entry: {
      web: "src/web/index.ts",
      react: "src/react/index.ts",
      vue: "src/vue/index.ts",
      ssr: "src/ssr/index.ts",
      "ssr-client": "src/ssr-client/index.ts",
    },
    dts: true,
    deps: {
      neverBundle: [
        "react",
        "react-dom",
        "vue",
        "@lit/react",
        "lit",
        "@lit-labs/ssr",
        "@lit-labs/ssr-client",
      ],
    },
  },
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
    setupFiles: ["./test/setup.ts"],
    server: {
      deps: {
        inline: ["vue"],
      },
    },
  },
  lint: {
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {},
});
