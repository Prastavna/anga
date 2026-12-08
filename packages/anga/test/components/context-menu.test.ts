import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/context-menu/element.ts";
import "../../src/web/menu/item-element.ts";
import "../../src/web/menu/separator-element.ts";
import type { AngaContextMenu } from "../../src/web/context-menu/element.ts";
import type { AngaMenuItem } from "../../src/web/menu/item-element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const markup = `
  <anga-context-menu>
    <div id="target" tabindex="0">Right-click this area</div>
    <anga-menu-item slot="items" value="copy">Copy</anga-menu-item>
    <anga-menu-item slot="items" value="paste">Paste</anga-menu-item>
    <anga-menu-item slot="items" value="delete" disabled>Delete</anga-menu-item>
  </anga-context-menu>
`;

const point = (type: string, x: number, y: number): MouseEvent =>
  new MouseEvent(type, { bubbles: true, composed: true, cancelable: true, clientX: x, clientY: y });

describe("anga-context-menu", () => {
  it("renders both parts and opens at the pointer coordinates", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-context-menu") as AngaContextMenu;
    const shadow = shadowOf(el);
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    const target = el.querySelector<HTMLElement>("#target")!;

    expect(shadow.querySelector('[part="trigger"]')).toBeTruthy();
    expect(panel.getAttribute("role")).toBe("menu");
    expect(panel.getAttribute("aria-label")).toBe("Context menu");

    const event = point("contextmenu", 120, 80);
    target.dispatchEvent(event);
    await settle(host);

    expect(event.defaultPrevented).toBe(true);
    expect(el.open).toBe(true);
    expect(panel.style.left).toBe("120px");
    expect(panel.style.top).toBe("80px");

    const items = Array.from(el.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    expect(document.activeElement).toBe(items[0]);
  });

  it("moves through items and selects with Enter", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-context-menu") as AngaContextMenu;
    const target = el.querySelector<HTMLElement>("#target")!;
    const items = Array.from(el.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const selected: Array<{ value: string }> = [];
    const closes: unknown[] = [];
    el.addEventListener("select", (event) =>
      selected.push((event as CustomEvent<{ value: string }>).detail),
    );
    el.addEventListener("close", (event) => closes.push((event as CustomEvent).detail));

    target.dispatchEvent(point("contextmenu", 40, 40));
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(items[0]!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);

    keydown(items[1]!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(items[0]!, "ArrowUp");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);

    keydown(items[1]!, "End");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);

    keydown(items[1]!, "Home");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(items[0]!, "Enter");
    await settle(host);
    expect(selected.at(-1)).toEqual({ value: "copy" });
    expect(closes).toHaveLength(1);
    expect(el.open).toBe(false);
  });

  it("opens from the keyboard at the target centre", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-context-menu") as AngaContextMenu;
    const target = el.querySelector<HTMLElement>("#target")!;

    target.getBoundingClientRect = () =>
      ({
        width: 200,
        height: 100,
        top: 50,
        left: 40,
        right: 240,
        bottom: 150,
        x: 40,
        y: 50,
      }) as DOMRect;

    keydown(target, "F10", { shiftKey: true });
    await settle(host);
    expect(el.open).toBe(true);

    const panel = shadowOf(el).querySelector<HTMLElement>('[part="panel"]')!;
    expect(panel.style.left).toBe("140px");
    expect(panel.style.top).toBe("100px");

    keydown(el.querySelector("anga-menu-item")!, "Escape");
    await settle(host);
    expect(el.open).toBe(false);
  });

  it("closes on Escape and on an outside pointerdown", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-context-menu") as AngaContextMenu;
    const target = el.querySelector<HTMLElement>("#target")!;
    const first = el.querySelector<AngaMenuItem>("anga-menu-item")!;

    target.dispatchEvent(point("contextmenu", 10, 10));
    await settle(host);
    keydown(first, "Escape");
    await settle(host);
    expect(el.open).toBe(false);

    target.dispatchEvent(point("contextmenu", 10, 10));
    await settle(host);
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, composed: true }));
    await settle(host);
    expect(el.open).toBe(false);
  });

  it("leaves the native menu alone when disabled", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-context-menu") as AngaContextMenu;
    const target = el.querySelector<HTMLElement>("#target")!;

    el.disabled = true;
    await settle(host);

    const event = point("contextmenu", 10, 10);
    target.dispatchEvent(event);
    await settle(host);

    expect(event.defaultPrevented).toBe(false);
    expect(el.open).toBe(false);
  });
});
