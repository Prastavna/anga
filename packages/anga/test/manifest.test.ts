import { describe, expect, it } from "vite-plus/test";
import { manifests } from "../src/manifests.ts";
import { adapters } from "../src/registry.ts";
import * as web from "../src/web/index.ts";
import { fixtures as extraFixtures } from "./fixtures/index.ts";

/**
 * The manifest is the documented contract. Adapter generation enforces props
 * and events; this suite keeps the rest of the contract honest.
 */

const INTERNAL_PROPS = new Set([
  "role",
  "open",
  "query",
  "activeIndex",
  "hasTitle",
  "hasFooter",
  "titleText",
]);

const baseFixture: Record<string, Record<string, unknown>> = {
  "anga-button": { loading: true, name: "intent", value: "save" },
  "anga-input": { label: "Label", hint: "Hint", error: "Error" },
  "anga-textarea": { label: "Label", hint: "Hint", error: "Error" },
  "anga-select": {
    label: "Label",
    hint: "Hint",
    error: "Error",
    placeholder: "Pick one",
    options: [{ value: "one", label: "One" }],
  },
  "anga-checkbox": { label: "Label", hint: "Hint" },
  "anga-checkbox-group": {
    label: "Label",
    hint: "Hint",
    error: "Error",
    options: [{ value: "one", label: "One", description: "First" }],
  },
  "anga-radio-group": {
    label: "Label",
    hint: "Hint",
    error: "Error",
    options: [{ value: "one", label: "One", description: "First" }],
  },
  "anga-switch": { label: "Label", hint: "Hint" },
  "anga-combobox": {
    label: "Label",
    hint: "Hint",
    error: "Error",
    options: [
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
    ],
  },
  "anga-tabs": { label: "Label" },
  "anga-tab": { panel: "one" },
  "anga-tab-panel": { name: "one" },
  "anga-dialog": { label: "Label" },
  "anga-menu": { label: "Label" },
  "anga-menu-item": { value: "one" },
  "anga-menu-separator": {},
  "anga-submenu": { label: "More" },
  "anga-tooltip": { content: "Helpful text" },
  "anga-error-summary": {
    heading: "Check these fields",
    errors: [{ label: "Email", message: "Required" }],
  },
  "anga-message": {
    name: "Ada",
    time: "10:02",
    status: "Delivered",
    avatarSrc: "/ada.png",
  },
  "anga-bubble": {},
  "anga-marker": {},
  "anga-spinner": {},
  "anga-prompt-input": {
    label: "Message",
    placeholder: "Ask anything",
    value: "Hello",
    status: "idle",
    maxRows: 6,
    accept: "image/*,.pdf",
  },
  "anga-attachment": {
    name: "brief.pdf",
    size: 2048,
    type: "application/pdf",
    status: "uploading",
    progress: 40,
    removable: true,
  },
  "anga-disclosure": { summary: "Details", open: true, variant: "bordered" },
  "anga-progress": { label: "Uploading", value: 25, max: 50, showValue: true },
  "anga-popover": { label: "Citation", panelRole: "dialog" },
  "anga-code-block": { code: "const answer = 42;", language: "ts", filename: "answer.ts" },
  "anga-trace": { label: "Agent trace" },
  "anga-trace-item": { title: "Search", status: "running", duration: "1.2s" },
};

const fixture: Record<string, Record<string, unknown>> = { ...baseFixture, ...extraFixtures };

const modules = (
  import.meta as ImportMeta & {
    glob: (pattern: string, options: { eager: true }) => Record<string, Record<string, unknown>>;
  }
).glob("../src/web/**/*element.ts", { eager: true });

async function load(entry: { entry: string; className: string }) {
  const mod = modules[`../src/web/${entry.entry}`];
  return mod?.[entry.className] as
    | (CustomElementConstructor & {
        manifest: unknown;
        properties?: Record<
          string,
          { attribute?: string | false; reflect?: boolean; type?: unknown }
        >;
        styles?: { cssText: string } | Array<{ cssText: string }>;
      })
    | undefined;
}

describe("component manifests", () => {
  it("describes every adapter in the same order", () => {
    expect(manifests.map((manifest) => manifest.tag)).toEqual(
      adapters.map((adapter) => adapter.manifest.tag),
    );
  });

  it("exports every registered element from the web entry", () => {
    for (const adapter of adapters) {
      expect(
        (web as Record<string, unknown>)[adapter.className],
        `${adapter.manifest.tag} is missing from src/web/index.ts`,
      ).toBeTruthy();
    }
  });

  it("matches the element properties, attributes and reflection", async () => {
    for (const adapter of adapters) {
      const ctor = await load(adapter);
      if (!ctor) throw new Error(`${adapter.manifest.tag} has no element class`);
      const properties = ctor.properties ?? {};
      const manifestProps = adapter.manifest.props.map((prop) => prop.name);

      for (const prop of adapter.manifest.props) {
        const lit = properties[prop.name];
        expect(lit, `${adapter.manifest.tag}.${prop.name} is not a Lit property`).toBeTruthy();
        if (!lit) continue;

        const litAttr = lit.attribute === false ? false : (lit.attribute ?? true);
        const manifestAttr = prop.attribute === false ? false : (prop.attribute ?? true);
        expect(litAttr, `${adapter.manifest.tag}.${prop.name} attribute`).toBe(manifestAttr);
        expect(Boolean(lit.reflect), `${adapter.manifest.tag}.${prop.name} reflect`).toBe(
          Boolean(prop.reflect),
        );

        const type = (lit.type as { name?: string } | undefined)?.name?.toLowerCase();
        if (type) {
          const expected = prop.type === "array" ? "array" : prop.type;
          expect(type, `${adapter.manifest.tag}.${prop.name} type`).toBe(expected);
        }
      }

      for (const prop of Object.keys(properties)) {
        if (manifestProps.includes(prop)) continue;
        expect(
          INTERNAL_PROPS.has(prop),
          `${adapter.manifest.tag}.${prop} is public but undocumented`,
        ).toBe(true);
      }
    }
  });

  it("documents only tokens the element actually reads", async () => {
    for (const adapter of adapters) {
      const ctor = await load(adapter);
      if (!ctor) throw new Error(`${adapter.manifest.tag} has no element class`);
      const styles = ctor.styles ? (Array.isArray(ctor.styles) ? ctor.styles : [ctor.styles]) : [];
      const cssText = styles.map((style) => style.cssText).join("\n");
      const used = new Set([...cssText.matchAll(/--anga-[a-z0-9-]+/g)].map((match) => match[0]));

      for (const token of adapter.manifest.tokens) {
        expect(used.has(token.name), `${adapter.manifest.tag} documents ${token.name}`).toBe(true);
      }
    }
  });

  it("renders every documented part", { timeout: 30_000 }, async () => {
    for (const adapter of adapters) {
      for (const part of adapter.manifest.parts) {
        const props = { ...fixture[adapter.manifest.tag] };
        if (adapter.manifest.tag === "anga-combobox") {
          props.options = [{ value: "one", label: "One" }];
          if (part.name === "empty") props.options = [];
          if (part.name === "group-label") {
            props.options = [{ value: "one", label: "One", group: "Group" }];
          }
          if (part.name === "loading") {
            props.options = [];
            props.loading = true;
          }
        }
        if (adapter.manifest.tag === "anga-data-table" && part.name.startsWith("group")) {
          props.error = "";
          props.groupBy = "city";
          props.aggregations = { name: "count" };
        }
        if (adapter.manifest.tag === "anga-data-table" && part.name === "cell-input") {
          props.error = "";
          props.loading = false;
          props.editable = true;
        }
        if (adapter.manifest.tag === "anga-tree" && part.name === "loading") {
          props.items = [{ id: "lazy", label: "Lazy", hasChildren: true }];
          props.expanded = [];
        }

        const element = document.createElement(adapter.manifest.tag) as HTMLElement & {
          updateComplete?: Promise<unknown>;
        };
        Object.assign(element, props);
        document.body.append(element);
        await element.updateComplete;

        if (adapter.manifest.tag === "anga-data-table" && part.name === "cell-input") {
          element.shadowRoot
            ?.querySelector("td.cell.editable")
            ?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }));
          await element.updateComplete;
        }
        if (adapter.manifest.tag === "anga-tree" && part.name === "loading") {
          element.shadowRoot
            ?.querySelector('[data-tree-id="lazy"] [part="toggle"]')
            ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          await element.updateComplete;
        }

        expect(
          element.shadowRoot?.querySelector(`[part~="${part.name}"]`),
          `${adapter.manifest.tag} part="${part.name}"`,
        ).toBeTruthy();
        element.remove();
      }
    }
  });
});
