import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/accordion/element.ts";
import "../../src/web/accordion-item/element.ts";
import type { AngaAccordion } from "../../src/web/accordion/element.ts";
import type { AngaAccordionItem } from "../../src/web/accordion-item/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const accordion = (attrs: string, body: string) =>
  `<anga-accordion ${attrs}>${body}</anga-accordion>`;

const itemsMarkup = `
  <anga-accordion-item value="one" title="One"><p>One body</p></anga-accordion-item>
  <anga-accordion-item value="two" title="Two"><p>Two body</p></anga-accordion-item>
  <anga-accordion-item value="three" title="Three"><p>Three body</p></anga-accordion-item>
`;

const triggerOf = (item: AngaAccordionItem): HTMLButtonElement =>
  shadowOf(item).querySelector<HTMLButtonElement>('[part="trigger"]')!;

describe("anga-accordion", () => {
  it("opens one item at a time in single mode", async () => {
    const host = await mount(accordion(`label="Sections"`, itemsMarkup));
    const el = host.querySelector("anga-accordion") as AngaAccordion;
    const items = Array.from(el.querySelectorAll<AngaAccordionItem>("anga-accordion-item"));
    const changes: Array<{ value: string | string[] }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string | string[] }>).detail),
    );

    expect(el.type).toBe("single");
    expect(el.collapsible).toBe(true);
    expect(shadowOf(el).querySelector('[part="root"]')?.getAttribute("aria-label")).toBe(
      "Sections",
    );

    triggerOf(items[0]!).click();
    await settle(host);
    expect(el.value).toBe("one");
    expect(items[0]!.open).toBe(true);
    expect(items[1]!.open).toBe(false);
    expect(changes.at(-1)).toEqual({ value: "one" });

    triggerOf(items[1]!).click();
    await settle(host);
    expect(el.value).toBe("two");
    expect(items[0]!.open).toBe(false);
    expect(items[1]!.open).toBe(true);

    triggerOf(items[1]!).click();
    await settle(host);
    expect(el.value).toBe("");
    expect(items[1]!.open).toBe(false);
    expect(changes.at(-1)).toEqual({ value: "" });
  });

  it("keeps the open item when collapsible is false", async () => {
    const host = await mount(accordion(``, itemsMarkup));
    const el = host.querySelector("anga-accordion") as AngaAccordion;
    const items = Array.from(el.querySelectorAll<AngaAccordionItem>("anga-accordion-item"));

    el.collapsible = false;
    await settle(host);

    triggerOf(items[0]!).click();
    await settle(host);
    expect(el.value).toBe("one");
    expect(items[0]!.open).toBe(true);

    triggerOf(items[0]!).click();
    await settle(host);
    expect(el.value).toBe("one");
    expect(items[0]!.open).toBe(true);
  });

  it("tracks an array of values in multiple mode", async () => {
    const host = await mount(accordion(`type="multiple"`, itemsMarkup));
    const el = host.querySelector("anga-accordion") as AngaAccordion;
    const items = Array.from(el.querySelectorAll<AngaAccordionItem>("anga-accordion-item"));

    expect(el.type).toBe("multiple");
    expect(Array.isArray(el.value)).toBe(true);
    expect(el.value).toEqual([]);

    triggerOf(items[0]!).click();
    await settle(host);
    expect(el.value).toEqual(["one"]);

    triggerOf(items[1]!).click();
    await settle(host);
    expect(el.value).toEqual(["one", "two"]);

    triggerOf(items[0]!).click();
    await settle(host);
    expect(el.value).toEqual(["two"]);

    el.value = ["three"];
    await settle(host);
    expect(items[0]!.open).toBe(false);
    expect(items[1]!.open).toBe(false);
    expect(items[2]!.open).toBe(true);
  });

  it("moves focus between item triggers with arrow keys, Home and End", async () => {
    const host = await mount(accordion(``, itemsMarkup));
    const el = host.querySelector("anga-accordion") as AngaAccordion;
    const items = Array.from(el.querySelectorAll<AngaAccordionItem>("anga-accordion-item"));

    triggerOf(items[0]!).focus();
    keydown(triggerOf(items[0]!), "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);

    keydown(triggerOf(items[1]!), "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[2]);

    keydown(triggerOf(items[2]!), "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(triggerOf(items[0]!), "ArrowUp");
    await settle(host);
    expect(document.activeElement).toBe(items[2]);

    keydown(triggerOf(items[2]!), "Home");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(triggerOf(items[0]!), "End");
    await settle(host);
    expect(document.activeElement).toBe(items[2]);
  });

  it("skips disabled items in the roving order", async () => {
    const host = await mount(
      accordion(
        ``,
        `
          <anga-accordion-item value="one" title="One">One</anga-accordion-item>
          <anga-accordion-item value="two" title="Two">Two</anga-accordion-item>
          <anga-accordion-item value="three" title="Three" disabled>Three</anga-accordion-item>
        `,
      ),
    );
    const el = host.querySelector("anga-accordion") as AngaAccordion;
    const items = Array.from(el.querySelectorAll<AngaAccordionItem>("anga-accordion-item"));

    triggerOf(items[1]!).focus();
    keydown(triggerOf(items[1]!), "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);
  });
});
