import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/toggle/element.ts";
import type { AngaToggle } from "../../src/web/toggle/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-toggle", () => {
  it("is a native pressed button", async () => {
    const host = await mount(`<anga-toggle value="bold">Bold</anga-toggle>`);
    const el = host.querySelector("anga-toggle") as AngaToggle;
    const button = shadowOf(el).querySelector<HTMLButtonElement>('[part="button"]')!;

    expect(button.type).toBe("button");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(el.pressed).toBe(false);
    expect(el.value).toBe("bold");
  });

  it("flips pressed and emits change", async () => {
    const host = await mount(`<anga-toggle value="bold">Bold</anga-toggle>`);
    const el = host.querySelector("anga-toggle") as AngaToggle;
    const button = shadowOf(el).querySelector<HTMLButtonElement>('[part="button"]')!;

    const changes: Array<{ pressed: boolean; value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ pressed: boolean; value: string }>).detail),
    );

    button.click();
    await settle(host);
    expect(el.pressed).toBe(true);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(changes.at(-1)).toEqual({ pressed: true, value: "bold" });

    button.click();
    await settle(host);
    expect(el.pressed).toBe(false);
    expect(changes.at(-1)).toEqual({ pressed: false, value: "bold" });
  });

  it("blocks activation when disabled", async () => {
    const host = await mount(`<anga-toggle value="bold" disabled>Bold</anga-toggle>`);
    const el = host.querySelector("anga-toggle") as AngaToggle;
    const button = shadowOf(el).querySelector<HTMLButtonElement>('[part="button"]')!;

    const changes: unknown[] = [];
    el.addEventListener("change", (event) => changes.push((event as CustomEvent).detail));

    expect(button.disabled).toBe(true);
    button.click();
    await settle(host);
    expect(el.pressed).toBe(false);
    expect(changes).toHaveLength(0);
  });

  it("reveals the icon only when the slot has content", async () => {
    const host = await mount(`<anga-toggle value="bold">Bold</anga-toggle>`);
    const el = host.querySelector("anga-toggle") as AngaToggle;
    const icon = shadowOf(el).querySelector<HTMLElement>('[part="icon"]')!;
    expect(icon.hasAttribute("hidden")).toBe(true);

    const slotIcon = document.createElement("span");
    slotIcon.slot = "icon";
    slotIcon.textContent = "B";
    el.append(slotIcon);
    await settle(host);
    expect(icon.hasAttribute("hidden")).toBe(false);
  });
});
