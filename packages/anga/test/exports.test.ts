import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import * as react from "../src/react/index.ts";
import { adapters } from "../src/registry.ts";
import * as vue from "../src/vue/index.ts";
import * as web from "../src/web/index.ts";

/**
 * The adapter registry is the contract. These tests catch the integration
 * mistakes that are easy to miss when a component is added: a missing barrel
 * export, a missing subpath export or a missing web entry.
 */

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
  exports: Record<string, unknown>;
};

const slugOf = (tag: string): string => tag.replace(/^anga-/, "");

describe("adapter registry", () => {
  it("exports every element from the web entry", () => {
    for (const { manifest, className } of adapters) {
      expect((web as Record<string, unknown>)[className], manifest.tag).toBeTruthy();
    }
  });

  it("exports every adapter from the React and Vue barrels", () => {
    for (const { manifest } of adapters) {
      expect(
        (react as Record<string, unknown>)[manifest.name],
        `react ${manifest.name}`,
      ).toBeTruthy();
      expect((vue as Record<string, unknown>)[manifest.name], `vue ${manifest.name}`).toBeTruthy();
    }
  });

  it("publishes a subpath export for web, React and Vue", () => {
    for (const { manifest } of adapters) {
      const slug = slugOf(manifest.tag);
      for (const flavour of ["web", "react", "vue"]) {
        expect(pkg.exports[`./${flavour}/${slug}`], `./${flavour}/${slug}`).toBeTruthy();
      }
    }
  });

  it("names the built files consistently", () => {
    for (const { manifest } of adapters) {
      const slug = slugOf(manifest.tag);
      for (const flavour of ["web", "react", "vue"]) {
        const entry = pkg.exports[`./${flavour}/${slug}`] as {
          types: string;
          default: string;
        };
        expect(entry.types).toBe(`./dist/${flavour}-${slug}.d.mts`);
        expect(entry.default).toBe(`./dist/${flavour}-${slug}.mjs`);
      }
    }
  });

  it("documents every adapter with a unique tag and name", () => {
    const tags = adapters.map(({ manifest }) => manifest.tag);
    const names = adapters.map(({ manifest }) => manifest.name);
    expect(new Set(tags).size).toBe(tags.length);
    expect(new Set(names).size).toBe(names.length);
  });
});
