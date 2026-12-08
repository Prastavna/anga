import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/accordion-item/element.ts";
import type { AngaAccordionItem } from "../../src/web/accordion-item/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const triggerOf = (el: AngaAccordionItem): HTMLButtonElement =>
  shadowOf(el).querySelector<HTMLButtonElement>('[part="trigger"]')!;

const panelOf = (el: AngaAccordionItem): HTMLElement =>
  shadowOf(el).querySelector<HTMLElement>('[part="panel"]')!;

describe("anga-accordion-item", () => {
  it("renders every part and wires the ARIA relationships", async () => {
    const host = await mount(
      `<anga-accordion-item value="one" title="One"><p>One body</p></anga-accordion-item>`,
    );
    const el = host.querySelector("anga-accordion-item") as AngaAccordionItem;
    const shadow = shadowOf(el);
    const trigger = triggerOf(el);
    const panel = panelOf(el);

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(shadow.querySelector('[part="header"]')).toBeTruthy();
    expect(shadow.querySelector('[part="icon"]')).toBeTruthy();
    expect(shadow.querySelector('[part="content"]')).toBeTruthy();
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger.type).toBe("button");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("role")).toBe("region");
    expect(panel.getAttribute("aria-labelledby")).toBe(trigger.id);
    expect(panel.hidden).toBe(true);
    expect(trigger.textContent).toContain("One");
  });

  it("toggles from the trigger and emits change", async () => {
    const host = await mount(
      `<anga-accordion-item value="one" title="One"><p>One body</p></anga-accordion-item>`,
    );
    const el = host.querySelector("anga-accordion-item") as AngaAccordionItem;
    const trigger = triggerOf(el);
    const panel = panelOf(el);
    const changes: Array<{ open: boolean; value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ open: boolean; value: string }>).detail),
    );

    trigger.click();
    await settle(host);
    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hidden).toBe(false);
    expect(changes.at(-1)).toEqual({ open: true, value: "one" });

    keydown(trigger, "Enter");
    await settle(host);
    expect(el.open).toBe(false);
    expect(panel.hidden).toBe(true);
    expect(changes.at(-1)).toEqual({ open: false, value: "one" });
  });

  it("blocks toggling while disabled", async () => {
    const host = await mount(
      `<anga-accordion-item value="one" title="One"><p>One body</p></anga-accordion-item>`,
    );
    const el = host.querySelector("anga-accordion-item") as AngaAccordionItem;
    const trigger = triggerOf(el);
    const changes: unknown[] = [];
    el.addEventListener("change", (event) => changes.push((event as CustomEvent).detail));

    el.disabled = true;
    await settle(host);
    expect(el.hasAttribute("disabled")).toBe(true);
    expect(trigger.getAttribute("aria-disabled")).toBe("true");

    trigger.click();
    await settle(host);
    expect(el.open).toBe(false);
    expect(changes).toHaveLength(0);
  });

  it("uses the title slot instead of the title prop", async () => {
    const host = await mount(`
      <anga-accordion-item value="one" title="Fallback">
        <span slot="title">Custom title</span>
        <p>Body</p>
      </anga-accordion-item>
    `);
    const el = host.querySelector("anga-accordion-item") as AngaAccordionItem;
    const shadow = shadowOf(el);

    expect(el.querySelector('[slot="title"]')?.textContent).toBe("Custom title");
    expect(shadow.querySelector(".title")?.textContent).not.toContain("Fallback");
  });
});
