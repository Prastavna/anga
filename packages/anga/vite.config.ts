import { defineConfig } from "vite-plus";
import { adapters } from "./src/registry.ts";

const componentEntries = Object.fromEntries(
  adapters.flatMap(({ manifest, entry }) => {
    const slug = manifest.tag.replace(/^anga-/, "");
    return [
      [`web-${slug}`, `src/web/${entry}`],
      [`react-${slug}`, `src/react/${slug}.ts`],
      [`vue-${slug}`, `src/vue/${slug}.ts`],
    ];
  }),
);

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
      icons: "src/icons.ts",
      messages: "src/messages.ts",
      ...componentEntries,
    },
    dts: true,
    deps: {
      neverBundle: [
        "react",
        "react-dom",
        "vue",
        "@lit/react",
        "@prastavna/icons",
        "lit",
        "parse5",
        "@lit-labs/ssr",
        "@lit-labs/ssr-client",
        "lightweight-charts",
        "@tradingview/lwc-plugin-accessibility",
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
