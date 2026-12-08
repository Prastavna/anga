import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/avatar/element.ts";
import type { AngaAvatar } from "../../src/web/avatar/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-avatar", () => {
  it("falls back to initials and exposes one accessible name", async () => {
    const host = await mount(`<anga-avatar name="Ada Lovelace"></anga-avatar>`);
    const el = host.querySelector("anga-avatar") as AngaAvatar;
    const shadow = shadowOf(el);

    const root = shadow.querySelector('[part="root"]')!;
    expect(root.getAttribute("role")).toBe("img");
    expect(root.getAttribute("aria-label")).toBe("Ada Lovelace");
    expect(shadow.querySelector('[part="fallback"]')?.textContent?.trim()).toBe("AL");
    expect(shadow.querySelector("img")?.hasAttribute("hidden")).toBe(true);
  });

  it("shows a loaded image and hides the initials", async () => {
    const host = await mount(`<anga-avatar name="Ada Lovelace" src="/ada.png"></anga-avatar>`);
    const el = host.querySelector("anga-avatar") as AngaAvatar;
    const shadow = shadowOf(el);

    const image = shadow.querySelector("img")!;
    expect(image.hasAttribute("hidden")).toBe(false);
    expect(image.getAttribute("src")).toBe("/ada.png");
    expect(image.getAttribute("alt")).toBe("");
    expect(shadow.querySelector('[part="fallback"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("returns to the fallback when the image fails", async () => {
    const host = await mount(`<anga-avatar name="Ada Lovelace" src="/missing.png"></anga-avatar>`);
    const el = host.querySelector("anga-avatar") as AngaAvatar;
    const shadow = shadowOf(el);

    shadow.querySelector("img")!.dispatchEvent(new Event("error"));
    await settle(host);
    expect(shadow.querySelector("img")?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="fallback"]')?.hasAttribute("hidden")).toBe(false);

    el.src = "/ada.png";
    await settle(host);
    expect(shadow.querySelector("img")?.hasAttribute("hidden")).toBe(false);
  });

  it("renders a presence dot only when a status is set", async () => {
    const host = await mount(`<anga-avatar name="Ada" status="online"></anga-avatar>`);
    const el = host.querySelector("anga-avatar") as AngaAvatar;
    const shadow = shadowOf(el);

    const status = shadow.querySelector('[part="status"]')!;
    expect(status.hasAttribute("hidden")).toBe(false);
    expect(status.getAttribute("aria-hidden")).toBe("true");

    el.status = "";
    await settle(host);
    expect(status.hasAttribute("hidden")).toBe(true);
  });
});
