import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/item/element.ts";
import type { AngaItem } from "../../src/web/item/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-item", () => {
  it("renders an anchor when href is set", async () => {
    const host = await mount(`
      <anga-item href="/docs" target="_blank" rel="noreferrer">
        <span slot="media">M</span>
        <span slot="title">Docs</span>
        <span slot="description">Read the guide</span>
        <span slot="actions">Open</span>
        <p>Body copy</p>
      </anga-item>
    `);
    const el = host.querySelector("anga-item") as AngaItem;
    const shadow = shadowOf(el);
    const root = shadow.querySelector('[part="root"]') as HTMLElement;

    expect(root.tagName).toBe("A");
    expect(root.getAttribute("href")).toBe("/docs");
    expect(root.getAttribute("target")).toBe("_blank");
    expect(root.getAttribute("rel")).toBe("noreferrer");
    expect(shadow.querySelector('[part="media"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="title"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="description"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="actions"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("renders a div and hides empty panes", async () => {
    const host = await mount(`<anga-item></anga-item>`);
    const el = host.querySelector("anga-item") as AngaItem;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="root"]')?.tagName).toBe("DIV");
    expect(shadow.querySelector('[part="media"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="content"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="title"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="description"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="actions"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("marks a disabled link and reveals a late title", async () => {
    const host = await mount(`<anga-item href="/docs"></anga-item>`);
    const el = host.querySelector("anga-item") as AngaItem;
    const shadow = shadowOf(el);

    el.disabled = true;
    await settle(host);
    expect(el.hasAttribute("disabled")).toBe(true);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-disabled")).toBe("true");

    const title = document.createElement("span");
    title.slot = "title";
    title.textContent = "Late title";
    el.append(title);
    await settle(host);
    expect(shadow.querySelector('[part="title"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="content"]')?.hasAttribute("hidden")).toBe(false);
  });
});
