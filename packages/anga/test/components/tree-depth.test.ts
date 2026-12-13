import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/tree/element.ts";
import type { AngaTree, TreeItem } from "../../src/web/tree/element.ts";
import { cleanup, expect, keydown, mount, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

async function setup(items: TreeItem[], init: Partial<AngaTree> = {}) {
  const host = await mount(`<anga-tree label="Files"></anga-tree>`);
  const el = host.querySelector("anga-tree") as AngaTree;
  el.items = items;
  Object.assign(el, init);
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
}

const item = (shadow: ShadowRoot, id: string) =>
  shadow.querySelector<HTMLElement>(`[data-tree-id="${id}"]`)!;

const row = (shadow: ShadowRoot, id: string) =>
  item(shadow, id).querySelector<HTMLElement>('[part="row"]')!;

const drag = (type: string, target: Element, init: MouseEventInit = {}): void => {
  target.dispatchEvent(
    new MouseEvent(type, { bubbles: true, composed: true, cancelable: true, ...init }),
  );
};

describe("anga-tree async branches", () => {
  it("emits load once and shows a status row while children arrive", async () => {
    const { el, shadow } = await setup([{ id: "root", label: "Root", hasChildren: true }]);
    const loads: Array<{ id: string }> = [];
    el.addEventListener("load", (event) =>
      loads.push((event as CustomEvent<{ id: string }>).detail),
    );

    expect(item(shadow, "root").getAttribute("aria-expanded")).toBe("false");
    shadow
      .querySelector<HTMLElement>('[data-tree-id="root"] [part="toggle"]')!
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle(el);

    expect(loads).toEqual([{ id: "root", item: { id: "root", label: "Root", hasChildren: true } }]);
    expect(item(shadow, "root").getAttribute("aria-expanded")).toBe("true");
    expect(shadow.querySelector('[part="loading"]')?.textContent).toContain("Loading");

    el.items = [
      {
        id: "root",
        label: "Root",
        hasChildren: true,
        children: [{ id: "child", label: "Child" }],
      },
    ];
    await settle(el);

    expect(shadow.querySelector('[part="loading"]')).toBe(null);
    expect(item(shadow, "child")).toBeTruthy();
    // The branch stayed open across the data replacement.
    expect(item(shadow, "root").getAttribute("aria-expanded")).toBe("true");

    // Expanding again does not ask for the children twice.
    keydown(item(shadow, "root"), "ArrowLeft");
    keydown(item(shadow, "root"), "ArrowRight");
    await settle(el);
    expect(loads).toHaveLength(1);
  });
});

describe("anga-tree tri-state checkboxes", () => {
  it("derives parent state from its leaves and toggles the subtree", async () => {
    const { el, shadow } = await setup(
      [
        {
          id: "a",
          label: "A",
          children: [
            { id: "a1", label: "A1" },
            { id: "a2", label: "A2" },
          ],
        },
        { id: "b", label: "B" },
      ],
      { checkable: true, expanded: ["a"] },
    );

    const checks: string[][] = [];
    el.addEventListener("check", (event) =>
      checks.push((event as CustomEvent<{ checked: string[] }>).detail.checked),
    );

    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("false");
    expect(item(shadow, "a").getAttribute("aria-selected")).toBe(null);

    row(shadow, "a1").click();
    await settle(el);
    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("mixed");
    expect(
      shadow.querySelector('[data-tree-id="a1"] [part="checkbox"]')?.getAttribute("data-state"),
    ).toBe("true");
    expect(checks.at(-1)).toEqual(["a1"]);

    row(shadow, "a2").click();
    await settle(el);
    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("true");

    // Clicking a fully checked parent clears its subtree.
    row(shadow, "a").click();
    await settle(el);
    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("false");
    expect(el.checked).toEqual([]);

    // Clicking again checks every enabled leaf.
    row(shadow, "a").click();
    await settle(el);
    expect(el.checked.sort()).toEqual(["a1", "a2"]);
    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("true");
  });

  it("does not count disabled leaves and keeps the checked prop authoritative", async () => {
    const { el, shadow } = await setup(
      [
        {
          id: "a",
          label: "A",
          children: [
            { id: "a1", label: "A1" },
            { id: "a2", label: "A2", disabled: true },
          ],
        },
      ],
      { checkable: true, expanded: ["a"], checked: ["a1"] },
    );

    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("true");
    row(shadow, "a1").click();
    await settle(el);
    expect(el.checked).toEqual([]);
    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("false");

    el.checked = ["a1"];
    await settle(el);
    expect(item(shadow, "a").getAttribute("aria-checked")).toBe("true");
  });
});

describe("anga-tree drag and drop", () => {
  const tree: TreeItem[] = [
    {
      id: "a",
      label: "A",
      children: [{ id: "a1", label: "A1" }],
    },
    { id: "b", label: "B", children: [{ id: "b1", label: "B1" }] },
    { id: "c", label: "C" },
  ];

  it("reports a drop after a leaf and inside a branch", async () => {
    const { el, shadow } = await setup(tree, { dragAndDrop: true, expanded: ["a", "b"] });
    const moves: Array<{ id: string; targetId: string; position: string }> = [];
    el.addEventListener("move", (event) =>
      moves.push((event as CustomEvent<{ id: string; targetId: string; position: string }>).detail),
    );

    drag("dragstart", row(shadow, "c"));
    drag("dragover", row(shadow, "a1"));
    drag("drop", row(shadow, "a1"));
    await settle(el);
    expect(moves.at(-1)).toEqual({ id: "c", targetId: "a1", position: "after" });
    expect(shadow.querySelector("[data-drop]")).toBe(null);

    drag("dragstart", row(shadow, "c"));
    drag("dragover", row(shadow, "b"));
    drag("drop", row(shadow, "b"));
    await settle(el);
    expect(moves.at(-1)).toEqual({ id: "c", targetId: "b", position: "inside" });
  });

  it("rejects a drop on the dragged item or one of its descendants", async () => {
    const { el, shadow } = await setup(tree, { dragAndDrop: true, expanded: ["a"] });
    const moves: unknown[] = [];
    el.addEventListener("move", (event) => moves.push((event as CustomEvent).detail));

    drag("dragstart", row(shadow, "a"));
    drag("dragover", row(shadow, "a1"));
    drag("drop", row(shadow, "a1"));
    await settle(el);
    expect(moves).toHaveLength(0);

    // The visual drop marker is never set for an invalid target.
    drag("dragstart", row(shadow, "a"));
    drag("dragover", row(shadow, "a"));
    await settle(el);
    expect(item(shadow, "a").getAttribute("data-drop")).toBe(null);
  });

  it("offers Alt+Arrow sibling reordering as the keyboard path", async () => {
    const { el, shadow } = await setup(tree, { dragAndDrop: true });
    const moves: Array<{ id: string; targetId: string; position: string }> = [];
    el.addEventListener("move", (event) =>
      moves.push((event as CustomEvent<{ id: string; targetId: string; position: string }>).detail),
    );

    keydown(item(shadow, "a"), "ArrowDown", { altKey: true });
    await settle(el);
    expect(moves.at(-1)).toEqual({ id: "a", targetId: "b", position: "after" });

    keydown(item(shadow, "b"), "ArrowUp", { altKey: true });
    await settle(el);
    expect(moves.at(-1)).toEqual({ id: "b", targetId: "a", position: "before" });
  });
});
