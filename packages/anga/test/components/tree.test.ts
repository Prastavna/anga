import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/tree/element.ts";
import type { AngaTree, TreeItem } from "../../src/web/tree/element.ts";
import { cleanup, expect, keydown, mount, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

const items: TreeItem[] = [
  { id: "a", label: "A", children: [{ id: "a1", label: "A1" }] },
  { id: "b", label: "B" },
];

async function setup(init: Partial<AngaTree> = {}) {
  const host = await mount(`<anga-tree label="Files"></anga-tree>`);
  const el = host.querySelector("anga-tree") as AngaTree;
  el.items = items;
  Object.assign(el, init);
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
}

const item = (shadow: ShadowRoot, id: string) =>
  shadow.querySelector<HTMLElement>(`[data-tree-id="${id}"]`)!;

const activeIn = (shadow: ShadowRoot) =>
  (shadow as ShadowRoot & { activeElement?: Element }).activeElement ?? null;

describe("anga-tree", () => {
  it("renders treeitems with ARIA position and expansion state", async () => {
    const { shadow } = await setup({ expanded: ["a"] });
    const treeitems = Array.from(shadow.querySelectorAll('[part="item"][role="treeitem"]'));

    expect(treeitems).toHaveLength(3);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("role")).toBe("tree");

    const a = item(shadow, "a");
    expect(a.getAttribute("aria-level")).toBe("1");
    expect(a.getAttribute("aria-setsize")).toBe("2");
    expect(a.getAttribute("aria-posinset")).toBe("1");
    expect(a.getAttribute("aria-expanded")).toBe("true");

    const a1 = item(shadow, "a1");
    expect(a1.getAttribute("aria-level")).toBe("2");
    expect(a1.getAttribute("aria-setsize")).toBe("1");
    expect(a1.getAttribute("aria-posinset")).toBe("1");
    expect(a1.hasAttribute("aria-expanded")).toBe(false);

    expect(shadow.querySelector('[part="toggle"]')).toBeTruthy();
    expect(shadow.querySelector('[part="label"]')?.textContent).toBe("A");
    expect(shadow.querySelector('[part="group"]')).toBeTruthy();
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("expands a branch with ArrowRight and reports the change", async () => {
    const { el, shadow } = await setup();
    const expanded: Array<{ id: string; expanded: boolean }> = [];
    el.addEventListener("expand", (event) =>
      expanded.push((event as CustomEvent<{ id: string; expanded: boolean }>).detail),
    );

    const a = item(shadow, "a");
    expect(a.getAttribute("aria-expanded")).toBe("false");
    a.focus();
    keydown(a, "ArrowRight");
    await settle(el);

    expect(item(shadow, "a").getAttribute("aria-expanded")).toBe("true");
    expect(shadow.querySelector('[data-tree-id="a1"]')).toBeTruthy();
    expect(expanded.at(-1)).toEqual({ id: "a", expanded: true });
  });

  it("collapses a branch with ArrowLeft", async () => {
    const { el, shadow } = await setup({ expanded: ["a"] });
    const expanded: Array<{ id: string; expanded: boolean }> = [];
    el.addEventListener("expand", (event) =>
      expanded.push((event as CustomEvent<{ id: string; expanded: boolean }>).detail),
    );

    const a = item(shadow, "a");
    a.focus();
    keydown(a, "ArrowLeft");
    await settle(el);

    expect(item(shadow, "a").getAttribute("aria-expanded")).toBe("false");
    expect(shadow.querySelector('[data-tree-id="a1"]')).toBeFalsy();
    expect(expanded.at(-1)).toEqual({ id: "a", expanded: false });
  });

  it("moves focus with ArrowDown and keeps one roving tab stop", async () => {
    const { el, shadow } = await setup({ expanded: ["a"] });
    const a = item(shadow, "a");
    expect(a.tabIndex).toBe(0);
    expect(item(shadow, "a1").tabIndex).toBe(-1);

    a.focus();
    keydown(a, "ArrowDown");
    await settle(el);

    const a1 = item(shadow, "a1");
    expect(activeIn(shadow)).toBe(a1);
    expect(a1.tabIndex).toBe(0);
    expect(item(shadow, "a").tabIndex).toBe(-1);

    keydown(a1, "End");
    await settle(el);
    expect(activeIn(shadow)).toBe(item(shadow, "b"));
  });

  it("selects with Enter in single mode", async () => {
    const { el, shadow } = await setup();
    const selected: string[][] = [];
    el.addEventListener("select", (event) =>
      selected.push((event as CustomEvent<{ selected: string[] }>).detail.selected),
    );

    const b = item(shadow, "b");
    b.focus();
    keydown(b, "Enter");
    await settle(el);

    expect(b.getAttribute("aria-selected")).toBe("true");
    expect(selected.at(-1)).toEqual(["b"]);
  });

  it("toggles membership in multiple mode", async () => {
    const { el, shadow } = await setup({ selectionMode: "multiple", selected: ["a"] });
    const selected: string[][] = [];
    el.addEventListener("select", (event) =>
      selected.push((event as CustomEvent<{ selected: string[] }>).detail.selected),
    );

    expect(item(shadow, "a").getAttribute("aria-selected")).toBe("true");

    const b = item(shadow, "b");
    b.focus();
    keydown(b, " ");
    await settle(el);
    expect(item(shadow, "b").getAttribute("aria-selected")).toBe("true");
    expect(selected.at(-1)).toEqual(["a", "b"]);

    keydown(item(shadow, "b"), " ");
    await settle(el);
    expect(item(shadow, "b").getAttribute("aria-selected")).toBe("false");
    expect(selected.at(-1)).toEqual(["a"]);
  });

  it("skips disabled items and expands siblings with *", async () => {
    const { el, shadow } = await setup({
      items: [
        { id: "a", label: "A", children: [{ id: "a1", label: "A1" }] },
        { id: "b", label: "B", disabled: true, children: [{ id: "b1", label: "B1" }] },
        { id: "c", label: "C", children: [{ id: "c1", label: "C1" }] },
      ],
    } as Partial<AngaTree>);

    const a = item(shadow, "a");
    a.focus();
    keydown(a, "ArrowDown");
    await settle(el);
    expect(activeIn(shadow)).toBe(item(shadow, "c"));

    keydown(item(shadow, "c"), "*");
    await settle(el);
    expect(item(shadow, "a").getAttribute("aria-expanded")).toBe("true");
    expect(item(shadow, "c").getAttribute("aria-expanded")).toBe("true");
    expect(item(shadow, "b").getAttribute("aria-expanded")).toBe("false");
  });
});
