import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/collapsible/element.ts";
import type { AngaCollapsible } from "../../src/web/collapsible/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const markup = `
  <anga-collapsible label="Details">
    <button slot="trigger" type="button">Toggle</button>
    <p>Hidden body</p>
  </anga-collapsible>
`;

const triggerOf = (el: AngaCollapsible): HTMLButtonElement =>
  el.querySelector<HTMLButtonElement>('[slot="trigger"]')!;

const panelOf = (el: AngaCollapsible): HTMLElement =>
  shadowOf(el).querySelector<HTMLElement>('[part="panel"]')!;

describe("anga-collapsible", () => {
  it("binds ARIA to the author trigger and keeps the panel in the DOM", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-collapsible") as AngaCollapsible;
    const trigger = triggerOf(el);
    const panel = panelOf(el);
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(shadow.querySelector('[part="trigger"]')).toBeTruthy();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.hidden).toBe(true);
    expect(panel.isConnected).toBe(true);
    expect(panel.querySelector("slot")).toBeTruthy();
    expect(el.textContent).toContain("Hidden body");
  });

  it("toggles from the author trigger and emits change", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-collapsible") as AngaCollapsible;
    const trigger = triggerOf(el);
    const panel = panelOf(el);
    const changes: Array<{ open: boolean }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ open: boolean }>).detail),
    );

    trigger.click();
    await settle(host);
    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hidden).toBe(false);
    expect(changes.at(-1)).toEqual({ open: true });

    keydown(trigger, "Enter");
    await settle(host);
    expect(el.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(panel.hidden).toBe(true);
    expect(changes.at(-1)).toEqual({ open: false });
  });

  it("does not close on Escape", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-collapsible") as AngaCollapsible;
    const trigger = triggerOf(el);

    trigger.click();
    await settle(host);
    keydown(trigger, "Escape");
    await settle(host);
    expect(el.open).toBe(true);
  });

  it("disables the trigger and leaves the tab order", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-collapsible") as AngaCollapsible;
    const trigger = triggerOf(el);

    el.disabled = true;
    await settle(host);
    expect(trigger.getAttribute("aria-disabled")).toBe("true");
    expect(trigger.getAttribute("tabindex")).toBe("-1");

    trigger.click();
    await settle(host);
    expect(el.open).toBe(false);

    el.disabled = false;
    await settle(host);
    expect(trigger.getAttribute("aria-disabled")).toBeNull();
    expect(trigger.getAttribute("tabindex")).toBeNull();

    trigger.click();
    await settle(host);
    expect(el.open).toBe(true);
  });
});
