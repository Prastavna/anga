import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/menubar/element.ts";
import "../../src/web/menu/element.ts";
import "../../src/web/menu/item-element.ts";
import type { AngaMenubar } from "../../src/web/menubar/element.ts";
import type { AngaMenuItem } from "../../src/web/menu/item-element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const markup = `
  <anga-menubar label="Main">
    <anga-menu label="File">
      <button slot="trigger" type="button">File</button>
      <anga-menu-item value="new">New</anga-menu-item>
      <anga-menu-item value="open">Open</anga-menu-item>
    </anga-menu>
    <anga-menu label="Edit">
      <button slot="trigger" type="button">Edit</button>
      <anga-menu-item value="undo">Undo</anga-menu-item>
    </anga-menu>
    <anga-menu label="View">
      <button slot="trigger" type="button">View</button>
      <anga-menu-item value="zoom">Zoom</anga-menu-item>
    </anga-menu>
  </anga-menubar>
`;

describe("anga-menubar", () => {
  it("renders a labelled menubar", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-menubar") as AngaMenubar;
    const root = shadowOf(el).querySelector('[part="root"]')!;

    expect(root.getAttribute("role")).toBe("menubar");
    expect(root.getAttribute("aria-label")).toBe("Main");
    expect(root.hasAttribute("aria-disabled")).toBe(false);

    el.disabled = true;
    await settle(host);
    expect(root.getAttribute("aria-disabled")).toBe("true");
  });

  it("moves focus between triggers with arrow keys, wrapping", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-menubar") as AngaMenubar;
    const triggers = Array.from(el.querySelectorAll<HTMLButtonElement>('button[slot="trigger"]'));

    triggers[0]!.focus();
    keydown(triggers[0]!, "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(triggers[1]);

    keydown(triggers[1]!, "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(triggers[2]);

    keydown(triggers[2]!, "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(triggers[0]);

    keydown(triggers[0]!, "ArrowLeft");
    await settle(host);
    expect(document.activeElement).toBe(triggers[2]);

    keydown(triggers[2]!, "Home");
    await settle(host);
    expect(document.activeElement).toBe(triggers[0]);

    keydown(triggers[0]!, "End");
    await settle(host);
    expect(document.activeElement).toBe(triggers[2]);
  });

  it("does not steal keys while a child menu is open", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-menubar") as AngaMenubar;
    const triggers = Array.from(el.querySelectorAll<HTMLButtonElement>('button[slot="trigger"]'));
    const item = el.querySelector<AngaMenuItem>("anga-menu-item")!;

    triggers[0]!.click();
    await settle(host);
    expect(document.activeElement).toBe(item);

    keydown(item, "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(item);
  });

  it("leaves Tab alone and ignores arrows when disabled", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-menubar") as AngaMenubar;
    const triggers = Array.from(el.querySelectorAll<HTMLButtonElement>('button[slot="trigger"]'));

    triggers[0]!.focus();
    keydown(triggers[0]!, "Tab");
    await settle(host);
    expect(document.activeElement).toBe(triggers[0]);

    el.disabled = true;
    await settle(host);
    keydown(triggers[0]!, "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(triggers[0]);
  });
});
