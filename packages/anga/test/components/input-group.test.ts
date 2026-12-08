import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/input-group/element.ts";
import type { AngaInputGroup } from "../../src/web/input-group/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-input-group", () => {
  it("joins an input with a prefix and suffix", async () => {
    const host = await mount(`
      <anga-input-group label="Amount">
        <span slot="prefix">$</span>
        <input value="10" />
        <span slot="suffix">USD</span>
      </anga-input-group>
    `);
    const el = host.querySelector("anga-input-group") as AngaInputGroup;
    const shadow = shadowOf(el);
    const root = shadow.querySelector('[part="root"]')!;

    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("Amount");
    expect(shadow.querySelector('[part="prefix"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="suffix"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="control"]')).toBeTruthy();
    expect(el.querySelector("input")?.value).toBe("10");
  });

  it("hides empty addons", async () => {
    const host = await mount(`
      <anga-input-group label="Plain"><input /></anga-input-group>
    `);
    const el = host.querySelector("anga-input-group") as AngaInputGroup;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="prefix"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="suffix"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("reveals an addon when content arrives", async () => {
    const host = await mount(`
      <anga-input-group label="Plain"><input /></anga-input-group>
    `);
    const el = host.querySelector("anga-input-group") as AngaInputGroup;
    const prefix = shadowOf(el).querySelector<HTMLElement>('[part="prefix"]')!;

    const addon = document.createElement("span");
    addon.slot = "prefix";
    addon.textContent = "$";
    el.append(addon);
    await settle(host);

    expect(prefix.hasAttribute("hidden")).toBe(false);
  });

  it("reflects its size", async () => {
    const host = await mount(
      `<anga-input-group label="Plain" size="lg"><input /></anga-input-group>`,
    );
    const el = host.querySelector("anga-input-group") as AngaInputGroup;

    expect(el.size).toBe("lg");
    expect(el.getAttribute("size")).toBe("lg");

    el.size = "sm";
    await settle(host);
    expect(el.getAttribute("size")).toBe("sm");
  });
});
