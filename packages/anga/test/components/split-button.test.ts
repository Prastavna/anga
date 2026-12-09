import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/split-button/element.ts";
import type { AngaSplitButton, SplitButtonItem } from "../../src/web/split-button/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const items: SplitButtonItem[] = [
  { value: "draft", label: "Save draft" },
  { value: "publish", label: "Publish" },
];

async function mountSplit(): Promise<{ host: HTMLDivElement; el: AngaSplitButton }> {
  const host = await mount(
    `<anga-split-button label="Save" menu-label="More save options"></anga-split-button>`,
  );
  const el = host.querySelector("anga-split-button") as AngaSplitButton;
  el.items = items;
  await settle(host);
  return { host, el };
}

function activeIn(el: HTMLElement): Element | null {
  return shadowOf(el).activeElement ?? document.activeElement;
}

describe("anga-split-button", () => {
  it("renders a primary action and a menu trigger", async () => {
    const { el } = await mountSplit();
    const shadow = shadowOf(el);
    const primary = shadow.querySelector<HTMLButtonElement>('[part="primary"]')!;
    const trigger = shadow.querySelector<HTMLButtonElement>('[part="trigger"]')!;

    expect(primary.textContent?.trim()).toBe("Save");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-label")).toBe("More save options");
    expect(shadow.querySelector('[part="panel"]')).toBeTruthy();
    expect(shadow.querySelectorAll('[part="item"]')).toHaveLength(2);
  });

  it("opens the menu and focuses the first item", async () => {
    const { host, el } = await mountSplit();
    const shadow = shadowOf(el);
    const trigger = shadow.querySelector<HTMLButtonElement>('[part="trigger"]')!;
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    const buttons = shadow.querySelectorAll<HTMLButtonElement>('[part="item"]');

    expect(panel.hasAttribute("open")).toBe(false);

    trigger.click();
    await settle(host);

    expect(panel.hasAttribute("open")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(activeIn(el)).toBe(buttons[0]);
  });

  it("opens on ArrowDown and selects an item", async () => {
    const { host, el } = await mountSplit();
    const shadow = shadowOf(el);
    const trigger = shadow.querySelector<HTMLButtonElement>('[part="trigger"]')!;
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    const buttons = shadow.querySelectorAll<HTMLButtonElement>('[part="item"]');

    const selected: Array<{ value: string }> = [];
    el.addEventListener("select", (event) =>
      selected.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    trigger.focus();
    keydown(trigger, "ArrowDown");
    await settle(host);
    expect(panel.hasAttribute("open")).toBe(true);

    buttons[1]!.click();
    await settle(host);

    expect(selected.at(-1)).toEqual({ value: "publish" });
    expect(panel.hasAttribute("open")).toBe(false);
    expect(activeIn(el)).toBe(trigger);
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const { host, el } = await mountSplit();
    const shadow = shadowOf(el);
    const trigger = shadow.querySelector<HTMLButtonElement>('[part="trigger"]')!;
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;

    trigger.click();
    await settle(host);
    expect(panel.hasAttribute("open")).toBe(true);

    keydown(panel, "Escape");
    await settle(host);

    expect(panel.hasAttribute("open")).toBe(false);
    expect(activeIn(el)).toBe(trigger);
  });

  it("blocks both buttons when disabled", async () => {
    const { host, el } = await mountSplit();
    const shadow = shadowOf(el);
    const primary = shadow.querySelector<HTMLButtonElement>('[part="primary"]')!;
    const trigger = shadow.querySelector<HTMLButtonElement>('[part="trigger"]')!;
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;

    el.disabled = true;
    await settle(host);

    expect(primary.disabled).toBe(true);
    expect(trigger.disabled).toBe(true);

    trigger.click();
    await settle(host);
    expect(panel.hasAttribute("open")).toBe(false);
  });

  it("skips disabled items in the keyboard order", async () => {
    const { host, el } = await mountSplit();
    el.items = [
      { value: "draft", label: "Save draft", disabled: true },
      { value: "publish", label: "Publish" },
    ];
    await settle(host);

    const shadow = shadowOf(el);
    const trigger = shadow.querySelector<HTMLButtonElement>('[part="trigger"]')!;
    const buttons = shadow.querySelectorAll<HTMLButtonElement>('[part="item"]');

    trigger.click();
    await settle(host);

    expect(activeIn(el)).toBe(buttons[1]);
  });
});
