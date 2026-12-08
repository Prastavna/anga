import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/menu/element.ts";
import "../../src/web/menu/item-element.ts";
import "../../src/web/menu/label-element.ts";
import "../../src/web/menu/group-element.ts";
import type { AngaMenu } from "../../src/web/menu/element.ts";
import type { AngaMenuItem } from "../../src/web/menu/item-element.ts";
import { cleanup, expect, keydown, mount, settle } from "./support.ts";

afterEach(cleanup);

const menu = (body: string) => `
  <anga-menu label="Format">
    <button slot="trigger" type="button">Open</button>
    ${body}
  </anga-menu>
`;

describe("anga-menu stateful items", () => {
  it("labels and groups items without adding them to the roving order", async () => {
    const host = await mount(
      menu(`
        <anga-menu-label>Style</anga-menu-label>
        <anga-menu-group label="Text">
          <anga-menu-item value="bold">Bold</anga-menu-item>
          <anga-menu-item value="italic">Italic</anga-menu-item>
        </anga-menu-group>
      `),
    );
    const el = host.querySelector("anga-menu") as AngaMenu;
    const items = Array.from(el.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    expect(
      host.querySelector("anga-menu-group")?.shadowRoot?.querySelector('[part="group"]'),
    ).toBeTruthy();
    expect(
      host.querySelector("anga-menu-label")?.shadowRoot?.querySelector('[part="label"]'),
    ).toBeTruthy();

    trigger.click();
    await settle(host);
    expect(document.activeElement).toBe(items[0]);
    keydown(items[0]!, "ArrowDown");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);
  });

  it("toggles a checkbox item and reports checked", async () => {
    const host = await mount(
      menu(`
        <anga-menu-item type="checkbox" value="wrap">Wrap lines</anga-menu-item>
      `),
    );
    const el = host.querySelector("anga-menu") as AngaMenu;
    const item = el.querySelector("anga-menu-item") as AngaMenuItem;
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    expect(item.getAttribute("role")).toBe("menuitemcheckbox");
    expect(item.getAttribute("aria-checked")).toBe("false");

    const selected: Array<{ value: string; checked?: boolean }> = [];
    const changed: Array<{ value: string; checked: boolean }> = [];
    el.addEventListener("select", (event) =>
      selected.push((event as unknown as CustomEvent<{ value: string; checked?: boolean }>).detail),
    );
    item.addEventListener("change", (event) =>
      changed.push((event as unknown as CustomEvent<{ value: string; checked: boolean }>).detail),
    );

    trigger.click();
    await settle(host);
    item.click();
    await settle(host);

    expect(item.checked).toBe(true);
    expect(item.getAttribute("aria-checked")).toBe("true");
    expect(changed.at(-1)).toEqual({ value: "wrap", checked: true });
    expect(selected.at(-1)).toEqual({ value: "wrap", checked: true });
  });

  it("keeps radio items in one name exclusive", async () => {
    const host = await mount(
      menu(`
        <anga-menu-item type="radio" name="align" value="left" checked>Left</anga-menu-item>
        <anga-menu-item type="radio" name="align" value="right">Right</anga-menu-item>
      `),
    );
    const el = host.querySelector("anga-menu") as AngaMenu;
    const items = Array.from(el.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    expect(items[0]!.getAttribute("role")).toBe("menuitemradio");
    expect(items[0]!.getAttribute("aria-checked")).toBe("true");

    trigger.click();
    await settle(host);
    items[1]!.click();
    await settle(host);

    expect(items[0]!.checked).toBe(false);
    expect(items[1]!.checked).toBe(true);
    expect(items[0]!.getAttribute("aria-checked")).toBe("false");
    expect(items[1]!.getAttribute("aria-checked")).toBe("true");
  });

  it("renders a shortcut hint and a description", async () => {
    const host = await mount(
      menu(`
        <anga-menu-item value="save" shortcut="Cmd+S" description="Write to disk">Save</anga-menu-item>
      `),
    );
    const el = host.querySelector("anga-menu") as AngaMenu;
    const item = el.querySelector("anga-menu-item") as AngaMenuItem;
    const shadow = item.shadowRoot!;

    expect(shadow.querySelector('[part="shortcut"]')?.textContent).toBe("Cmd+S");
    expect(shadow.querySelector('[part="description"]')?.textContent).toBe("Write to disk");
    expect(shadow.querySelector('[part="indicator"]')?.hasAttribute("hidden")).toBe(true);
  });
});
