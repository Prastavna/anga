import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/color-picker/element.ts";
import type { AngaColorPicker } from "../../src/web/color-picker/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";
import { internalsOf } from "../setup.ts";

afterEach(cleanup);

describe("anga-color-picker", () => {
  it("renders the swatch and the text input", async () => {
    const host = await mount(`
      <anga-color-picker label="Brand" value="#3366ff"></anga-color-picker>
    `);
    const el = host.querySelector("anga-color-picker") as AngaColorPicker;
    el.presets = ["#3366ff", "#ff3366"];
    await settle(host);
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="swatch"]')).toBeTruthy();
    expect(shadow.querySelector<HTMLInputElement>('[part="input"]')?.value).toBe("#3366ff");
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Brand");
    expect(shadow.querySelectorAll('[part="preset"]').length).toBe(2);
  });

  it("opens the panel from the swatch", async () => {
    const host = await mount(
      `<anga-color-picker label="Brand" value="#3366ff"></anga-color-picker>`,
    );
    const el = host.querySelector("anga-color-picker") as AngaColorPicker;
    const shadow = shadowOf(el);
    const swatch = shadow.querySelector<HTMLButtonElement>('[part="swatch"]')!;

    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
    expect(swatch.getAttribute("aria-expanded")).toBe("false");

    swatch.click();
    await settle(host);

    expect(swatch.getAttribute("aria-expanded")).toBe("true");
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("selects a preset and emits change", async () => {
    const host = await mount(
      `<anga-color-picker label="Brand" value="#3366ff"></anga-color-picker>`,
    );
    const el = host.querySelector("anga-color-picker") as AngaColorPicker;
    el.presets = ["#3366ff", "#ff3366"];
    await settle(host);
    const shadow = shadowOf(el);
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail);
    });

    shadow.querySelector<HTMLButtonElement>('[part="swatch"]')!.click();
    await settle(host);
    shadow.querySelectorAll<HTMLButtonElement>('[part="preset"]')[1]!.click();
    await settle(host);

    expect(el.value).toBe("#ff3366");
    expect(changes.at(-1)).toEqual({ value: "#ff3366" });
    expect(shadow.querySelector<HTMLInputElement>('[part="input"]')?.value).toBe("#ff3366");
  });

  it("clears the value", async () => {
    const host = await mount(
      `<anga-color-picker label="Brand" value="#3366ff"></anga-color-picker>`,
    );
    const el = host.querySelector("anga-color-picker") as AngaColorPicker;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail);
    });

    const clear = shadow.querySelector<HTMLButtonElement>('[part="clear"]')!;
    expect(clear.hasAttribute("hidden")).toBe(false);
    clear.click();
    await settle(host);

    expect(el.value).toBe("");
    expect(changes.at(-1)).toEqual({ value: "" });
  });

  it("submits the value through the form internals", async () => {
    const host = await mount(`
      <anga-color-picker name="brand" label="Brand" value="#3366ff"></anga-color-picker>
    `);
    const el = host.querySelector("anga-color-picker") as AngaColorPicker;
    const internals = internalsOf(el)!;
    const captured: unknown[] = [];
    internals.setFormValue = (value) => captured.push(value);

    el.value = "#ff0000";
    await settle(host);

    expect(captured.at(-1)).toBe("#ff0000");
  });

  it("closes the panel on Escape", async () => {
    const host = await mount(`<anga-color-picker label="Brand"></anga-color-picker>`);
    const el = host.querySelector("anga-color-picker") as AngaColorPicker;
    const shadow = shadowOf(el);

    shadow.querySelector<HTMLButtonElement>('[part="swatch"]')!.click();
    await settle(host);
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(false);

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }),
    );
    await settle(host);
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
  });
});
