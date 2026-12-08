import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/navigation-menu-item/element.ts";
import type { AngaNavigationMenuItem } from "../../src/web/navigation-menu-item/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const item = (body = `<a href="#one">One</a>`) => `
  <anga-navigation-menu-item label="Products" value="products">${body}</anga-navigation-menu-item>
`;

const triggerOf = (el: AngaNavigationMenuItem): HTMLButtonElement =>
  shadowOf(el).querySelector<HTMLButtonElement>('[part="trigger"]')!;

const panelOf = (el: AngaNavigationMenuItem): HTMLElement =>
  shadowOf(el).querySelector<HTMLElement>('[part="panel"]')!;

describe("anga-navigation-menu-item", () => {
  it("opens and closes the panel from the trigger", async () => {
    const host = await mount(item());
    const el = host.querySelector("anga-navigation-menu-item") as AngaNavigationMenuItem;
    const trigger = triggerOf(el);
    const panel = panelOf(el);
    const changes: Array<{ open: boolean }> = [];
    el.addEventListener("open-change", (event) =>
      changes.push((event as unknown as CustomEvent<{ open: boolean }>).detail),
    );

    expect(el.label).toBe("Products");
    expect(trigger.getAttribute("aria-haspopup")).toBe("true");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.hasAttribute("popover")).toBe(true);
    expect(panel.hasAttribute("hidden")).toBe(true);

    trigger.click();
    await settle(host);
    expect(el.open).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hasAttribute("hidden")).toBe(false);
    expect(changes.at(-1)).toEqual({ open: true });

    trigger.click();
    await settle(host);
    expect(el.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(panel.hasAttribute("hidden")).toBe(true);
    expect(changes.at(-1)).toEqual({ open: false });
  });

  it("opens with the keyboard and focuses the first link", async () => {
    const host = await mount(item());
    const el = host.querySelector("anga-navigation-menu-item") as AngaNavigationMenuItem;
    const trigger = triggerOf(el);
    const link = el.querySelector("a")!;

    keydown(trigger, "Enter");
    await settle(host);
    expect(el.open).toBe(true);

    keydown(trigger, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(link);

    keydown(trigger, "Escape");
    await settle(host);
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(el);
  });

  it("closes on an outside pointerdown and on an inside link click", async () => {
    const host = await mount(item());
    const el = host.querySelector("anga-navigation-menu-item") as AngaNavigationMenuItem;
    const trigger = triggerOf(el);
    const link = el.querySelector("a")!;

    trigger.click();
    await settle(host);
    document.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    await settle(host);
    expect(el.open).toBe(false);

    trigger.click();
    await settle(host);
    link.click();
    await settle(host);
    expect(el.open).toBe(false);
  });

  it("closes when focus leaves the item", async () => {
    const host = await mount(item());
    const el = host.querySelector("anga-navigation-menu-item") as AngaNavigationMenuItem;
    const trigger = triggerOf(el);
    const outside = document.createElement("button");
    document.body.append(outside);

    trigger.click();
    await settle(host);
    expect(el.open).toBe(true);

    trigger.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, composed: true, relatedTarget: outside }),
    );
    await settle(host);
    expect(el.open).toBe(false);
    outside.remove();
  });

  it("does not open while disabled", async () => {
    const host = await mount(item());
    const el = host.querySelector("anga-navigation-menu-item") as AngaNavigationMenuItem;
    const trigger = triggerOf(el);

    el.disabled = true;
    await settle(host);
    expect(el.hasAttribute("disabled")).toBe(true);

    trigger.click();
    await settle(host);
    expect(el.open).toBe(false);
  });
});
