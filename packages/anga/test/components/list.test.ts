import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/list/element.ts";
import type { AngaList } from "../../src/web/list/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const members = [
  { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
  { id: "grace", title: "Grace Hopper", description: "Admiral", meta: "Member" },
];

const changeControl = async (root: ShadowRoot, index: number, checked: boolean) => {
  const input = root.querySelectorAll<HTMLInputElement>('[part="action"] input')[index];
  if (!input) throw new Error(`selection control ${index} not found`);
  input.checked = checked;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

describe("anga-list", () => {
  it("renders every row with its text parts", async () => {
    const host = await mount(`<anga-list label="Members" selection-mode="multiple"></anga-list>`);
    const el = host.querySelector("anga-list") as AngaList;
    el.items = members;
    await settle(host);
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(shadow.querySelector('[part="list"]')?.getAttribute("aria-label")).toBe("Members");
    expect(shadow.querySelectorAll('[part="item"]').length).toBe(2);
    expect(shadow.querySelector('[part="title"]')?.textContent?.trim()).toBe("Ada Lovelace");
    expect(shadow.querySelector('[part="description"]')?.textContent?.trim()).toBe("Engineer");
    expect(shadow.querySelector('[part="meta"]')?.textContent?.trim()).toBe("Admin");
    expect(shadow.querySelector('[part="action"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("toggles multiple selection and emits the selected ids", async () => {
    const host = await mount(`<anga-list label="Members" selection-mode="multiple"></anga-list>`);
    const el = host.querySelector("anga-list") as AngaList;
    el.items = members;
    el.selected = ["ada"];
    await settle(host);
    const shadow = shadowOf(el);
    const events: Array<{ selected: string[] }> = [];
    el.addEventListener("select", (event) => {
      events.push((event as CustomEvent<{ selected: string[] }>).detail);
    });

    await changeControl(shadow, 1, true);
    await settle(host);

    expect(el.selected).toEqual(["ada", "grace"]);
    expect(events.at(-1)).toEqual({ selected: ["ada", "grace"] });

    await changeControl(shadow, 1, false);
    await settle(host);

    expect(el.selected).toEqual(["ada"]);
    expect(events.at(-1)).toEqual({ selected: ["ada"] });
  });

  it("renders a link when the item has href", async () => {
    const host = await mount(`<anga-list label="Links"></anga-list>`);
    const el = host.querySelector("anga-list") as AngaList;
    el.items = [{ id: "home", title: "Home", href: "/home" }];
    await settle(host);

    const link = shadowOf(el).querySelector<HTMLAnchorElement>("a");
    expect(link).toBeTruthy();
    expect(link?.getAttribute("href")).toBe("/home");
    expect(link?.textContent).toContain("Home");
  });

  it("shows the empty part only when there are no rows", async () => {
    const host = await mount(`<anga-list></anga-list>`);
    const el = host.querySelector("anga-list") as AngaList;
    let empty = shadowOf(el).querySelector('[part="empty"]');

    expect(empty?.hasAttribute("hidden")).toBe(false);
    expect(empty?.textContent).toContain("List is empty");

    el.items = members;
    await settle(host);
    empty = shadowOf(el).querySelector('[part="empty"]');
    expect(empty?.hasAttribute("hidden")).toBe(true);
  });
});
