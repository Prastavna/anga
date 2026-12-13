import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/menu/element.ts";
import "../../src/web/menu/item-element.ts";
import "../../src/web/menu/submenu-element.ts";
import type { AngaMenu } from "../../src/web/menu/element.ts";
import type { AngaMenuItem } from "../../src/web/menu/item-element.ts";
import type { AngaSubmenu } from "../../src/web/menu/submenu-element.ts";
import { cleanup, expect, keydown, mount, settle } from "./support.ts";

afterEach(cleanup);

const menu = (body: string, attrs = "") => `
  <anga-menu label="Actions" ${attrs}>
    <button slot="trigger" type="button">Open</button>
    ${body}
  </anga-menu>
`;

const nestedMenu = `
  <anga-menu-item value="rename">Rename</anga-menu-item>
  <anga-submenu label="Share">
    <anga-menu-item value="email">Email</anga-menu-item>
    <anga-menu-item value="link">Copy link</anga-menu-item>
  </anga-submenu>
  <anga-menu-item value="archive">Archive</anga-menu-item>
`;

describe("anga-submenu", () => {
  it("renders a menu row and a nested menu panel", async () => {
    const host = await mount(menu(nestedMenu));
    const submenu = host.querySelector("anga-submenu") as AngaSubmenu;
    const shadow = submenu.shadowRoot!;
    const row = shadow.querySelector('[part="row"]')!;

    expect(row.getAttribute("role")).toBe("menuitem");
    expect(row.getAttribute("aria-haspopup")).toBe("menu");
    expect(row.getAttribute("aria-expanded")).toBe("false");
    expect(row.getAttribute("tabindex")).toBe("-1");
    expect(submenu.getAttribute("aria-disabled")).toBe(null);
    expect(shadow.querySelector('[part="label"]')?.textContent).toBe("Share");
    expect(shadow.querySelector('[part="chevron"]')).toBeTruthy();
    expect(shadow.querySelector('[part="panel"]')?.getAttribute("role")).toBe("menu");
    expect(shadow.querySelector('[part="panel"]')?.getAttribute("aria-label")).toBe("Share");
  });

  it("opens on click, moves focus into the nested items and closes with Escape", async () => {
    const host = await mount(menu(nestedMenu));
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    trigger.click();
    await settle(host);
    expect(el.open).toBe(true);

    submenu.click();
    await settle(host);
    expect(submenu.open).toBe(true);
    expect(submenu.shadowRoot!.querySelector('[part="row"]')!.getAttribute("aria-expanded")).toBe(
      "true",
    );
    expect(document.activeElement).toBe(nested[0]);

    keydown(nested[0]!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(nested[1]);

    keydown(nested[1]!, "Escape");
    await settle(host);
    expect(submenu.open).toBe(false);
    // Escape closes the submenu only; the parent menu stays open.
    expect(el.open).toBe(true);
    expect(document.activeElement).toBe(submenu);
  });

  it("opens from the keyboard and closes with the opposite arrow", async () => {
    const host = await mount(menu(nestedMenu));
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    trigger.click();
    await settle(host);
    keydown(el.querySelector("anga-menu-item")!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(submenu);

    keydown(submenu, "ArrowRight");
    await settle(host);
    expect(submenu.open).toBe(true);
    expect(document.activeElement).toBe(nested[0]);

    keydown(nested[0]!, "ArrowLeft");
    await settle(host);
    expect(submenu.open).toBe(false);
    expect(el.open).toBe(true);
    expect(document.activeElement).toBe(submenu);
  });

  it("joins the parent roving order", async () => {
    const host = await mount(menu(nestedMenu));
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;
    const items = Array.from(el.querySelectorAll<AngaMenuItem>("anga-menu-item")).filter(
      (item) => item.closest("anga-submenu") === null,
    );

    trigger.click();
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(items[0]!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(submenu);

    keydown(submenu, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);
  });

  it("bubbles the nested choice to the menu and closes it", async () => {
    const host = await mount(menu(nestedMenu));
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;
    const selected: Array<{ value: string; checked?: boolean }> = [];
    el.addEventListener("select", (event) =>
      selected.push((event as unknown as CustomEvent<{ value: string; checked?: boolean }>).detail),
    );

    trigger.click();
    await settle(host);
    submenu.click();
    await settle(host);
    nested[1]!.click();
    await settle(host);

    expect(selected).toEqual([{ value: "link" }]);
    expect(submenu.open).toBe(false);
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps the parent menu open when close-on-select is off", async () => {
    const host = await mount(menu(nestedMenu));
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    el.closeOnSelect = false;
    await settle(host);
    expect(el.closeOnSelect).toBe(false);
    trigger.click();
    await settle(host);
    submenu.click();
    await settle(host);
    nested[0]!.click();
    await settle(host);

    expect(submenu.open).toBe(false);
    expect(el.open).toBe(true);
  });

  it("swaps the expand and collapse arrows in RTL", async () => {
    const host = await mount(`<div dir="rtl">${menu(nestedMenu)}</div>`);
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    // happy-dom does not resolve `direction` from an ancestor `dir`, so state
    // it on the host. Browsers inherit it and the browser suite covers that.
    submenu.style.direction = "rtl";
    trigger.click();
    await settle(host);
    keydown(el.querySelector("anga-menu-item")!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(submenu);

    keydown(submenu, "ArrowRight");
    await settle(host);
    expect(submenu.open).toBe(false);

    keydown(submenu, "ArrowLeft");
    await settle(host);
    expect(submenu.open).toBe(true);
    expect(document.activeElement).toBe(nested[0]);

    keydown(nested[0]!, "ArrowRight");
    await settle(host);
    expect(submenu.open).toBe(false);
    expect(document.activeElement).toBe(submenu);
  });

  it("runs typeahead inside the nested menu", async () => {
    const host = await mount(menu(nestedMenu));
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const nested = Array.from(submenu.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    trigger.click();
    await settle(host);
    submenu.click();
    await settle(host);
    keydown(nested[0]!, "c");
    await settle(host);
    expect(document.activeElement).toBe(nested[1]);
  });

  it("does not open or take focus when disabled", async () => {
    const host = await mount(`
      <anga-menu label="Actions">
        <button slot="trigger" type="button">Open</button>
        <anga-menu-item value="rename">Rename</anga-menu-item>
        <anga-submenu label="Share" disabled>
          <anga-menu-item value="email">Email</anga-menu-item>
        </anga-submenu>
      </anga-menu>
    `);
    const el = host.querySelector("anga-menu") as AngaMenu;
    const submenu = el.querySelector("anga-submenu") as AngaSubmenu;
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    expect(submenu.shadowRoot!.querySelector('[part="row"]')!.getAttribute("aria-disabled")).toBe(
      "true",
    );

    trigger.click();
    await settle(host);
    submenu.click();
    await settle(host);
    expect(submenu.open).toBe(false);

    keydown(el.querySelector("anga-menu-item")!, "ArrowDown");
    await settle(host);
    // The disabled submenu is skipped, so focus wraps back to the first item.
    expect(document.activeElement).toBe(el.querySelector("anga-menu-item"));
  });

  it("closes a nested submenu when its own item is chosen", async () => {
    const host = await mount(`
      <anga-menu label="Actions">
        <button slot="trigger" type="button">Open</button>
        <anga-submenu label="More">
          <anga-submenu label="Share">
            <anga-menu-item value="email">Email</anga-menu-item>
          </anga-submenu>
        </anga-submenu>
      </anga-menu>
    `);
    const el = host.querySelector("anga-menu") as AngaMenu;
    const outer = el.querySelector("anga-submenu") as AngaSubmenu;
    const inner = outer.querySelector("anga-submenu") as AngaSubmenu;
    const item = inner.querySelector("anga-menu-item") as AngaMenuItem;
    const selected: Array<{ value: string }> = [];
    el.addEventListener("select", (event) =>
      selected.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    (el.querySelector('button[slot="trigger"]') as HTMLButtonElement).click();
    await settle(host);
    outer.click();
    await settle(host);
    inner.click();
    await settle(host);

    expect(outer.open).toBe(true);
    expect(inner.open).toBe(true);
    expect(document.activeElement).toBe(item);

    item.click();
    await settle(host);
    expect(selected).toEqual([{ value: "email" }]);
    expect(inner.open).toBe(false);
    expect(outer.open).toBe(false);
    expect(el.open).toBe(false);
  });
});
