import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/context-menu/element.ts";
import "../../src/web/menu/item-element.ts";
import "../../src/web/menu/submenu-element.ts";
import "../../src/web/menu/separator-element.ts";
import type { AngaContextMenu } from "../../src/web/context-menu/element.ts";
import type { AngaMenuItem } from "../../src/web/menu/item-element.ts";
import type { AngaSubmenu } from "../../src/web/menu/submenu-element.ts";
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

  it("nests a submenu and reports its choice", async () => {
    const host = await mount(`
      <anga-context-menu>
        <div id="target" tabindex="0">Right-click this area</div>
        <anga-menu-item slot="items" value="copy">Copy</anga-menu-item>
        <anga-submenu slot="items" label="Share">
          <anga-menu-item value="email">Email</anga-menu-item>
          <anga-menu-item value="link">Copy link</anga-menu-item>
        </anga-submenu>
      </anga-context-menu>
    `);
    const el = host.querySelector("anga-context-menu") as AngaContextMenu;
    const target = el.querySelector<HTMLElement>("#target")!;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const selected: Array<{ value: string }> = [];
    el.addEventListener("select", (event) =>
      selected.push((event as CustomEvent<{ value: string }>).detail),
    );

    target.dispatchEvent(point("contextmenu", 30, 30));
    await settle(host);
    keydown(el.querySelector("anga-menu-item")!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(submenu);

    keydown(submenu, "ArrowRight");
    await settle(host);
    expect(submenu.open).toBe(true);
    expect(document.activeElement).toBe(nested[0]);

    // The nested items do not join the context menu's own roving order.
    keydown(nested[0]!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(nested[1]);

    nested[1]!.click();
    await settle(host);
    expect(selected).toEqual([{ value: "link" }]);
    expect(submenu.open).toBe(false);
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
