import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/descriptions/element.ts";
import type { AngaDescriptions } from "../../src/web/descriptions/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-descriptions", () => {
  it("renders terms and descriptions from items", async () => {
    const host = await mount(`<anga-descriptions></anga-descriptions>`);
    const el = host.querySelector("anga-descriptions") as AngaDescriptions;
    el.items = [
      { label: "Name", value: "Ada Lovelace" },
      { label: "Role", value: "Engineer" },
    ];
    await settle(host);
    const shadow = shadowOf(el);

    const terms = Array.from(shadow.querySelectorAll('[part="term"]')).map((term) =>
      term.textContent?.trim(),
    );
    const descriptions = Array.from(shadow.querySelectorAll('[part="description"]')).map(
      (description) => description.textContent?.trim(),
    );

    expect(terms).toEqual(["Name", "Role"]);
    expect(descriptions).toEqual(["Ada Lovelace", "Engineer"]);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-label")).toBe("Details");
    expect(shadow.querySelectorAll('[part="item"]').length).toBe(2);
  });

  it("sets the column count on the grid", async () => {
    const host = await mount(`<anga-descriptions columns="3"></anga-descriptions>`);
    const el = host.querySelector("anga-descriptions") as AngaDescriptions;
    el.items = [{ label: "Name", value: "Ada Lovelace" }];
    await settle(host);

    const root = shadowOf(el).querySelector<HTMLElement>('[part="root"]');
    expect(root?.style.getPropertyValue("--anga-descriptions-columns")).toBe("3");
  });

  it("spans an item across columns when span is set", async () => {
    const host = await mount(`<anga-descriptions columns="3"></anga-descriptions>`);
    const el = host.querySelector("anga-descriptions") as AngaDescriptions;
    el.items = [
      { label: "Name", value: "Ada Lovelace" },
      { label: "Bio", value: "Mathematician", span: 2 },
    ];
    await settle(host);

    const items = shadowOf(el).querySelectorAll<HTMLElement>('[part="item"]');
    expect(items[0]?.style.getPropertyValue("grid-column")).toBe("");
    expect(items[1]?.style.getPropertyValue("grid-column")).toContain("span 2");
  });

  it("reflects the bordered state", async () => {
    const host = await mount(`<anga-descriptions bordered></anga-descriptions>`);
    const el = host.querySelector("anga-descriptions") as AngaDescriptions;

    expect(el.bordered).toBe(true);
    expect(el.hasAttribute("bordered")).toBe(true);
  });
});
