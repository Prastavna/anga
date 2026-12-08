import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/drawer/element.ts";
import type { AngaDrawer } from "../../src/web/drawer/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const drawer = (body = "<p>Body copy</p>") => `
  <anga-drawer label="Filters" close-label="Dismiss">
    <h2 slot="title">Filters</h2>
    ${body}
    <button slot="footer" type="button">Apply</button>
  </anga-drawer>
`;

const pointer = (type: string, y: number): PointerEvent =>
  new PointerEvent(type, {
    bubbles: true,
    composed: true,
    cancelable: true,
    pointerId: 1,
    pointerType: "touch",
    button: 0,
    clientX: 40,
    clientY: y,
  });

describe("anga-drawer", () => {
  it("renders the documented parts and opens as a modal", async () => {
    const host = await mount(drawer());
    const el = host.querySelector("anga-drawer") as AngaDrawer;
    const shadow = shadowOf(el);
    const dialog = shadow.querySelector("dialog")!;

    for (const part of [
      "dialog",
      "panel",
      "handle",
      "header",
      "title",
      "body",
      "footer",
      "close",
      "backdrop",
    ]) {
      expect(shadow.querySelector(`[part="${part}"]`), part).toBeTruthy();
    }

    expect(el.open).toBe(false);
    expect(dialog.open).toBe(false);

    el.open = true;
    await settle(host);
    expect(dialog.open).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(dialog.getAttribute("aria-label")).toBe("Filters");
  });

  it("closes with each reason and releases the scroll lock", async () => {
    const host = await mount(drawer());
    const el = host.querySelector("anga-drawer") as AngaDrawer;
    const shadow = shadowOf(el);
    const dialog = shadow.querySelector("dialog")!;
    const closes: Array<{ reason: string }> = [];
    el.addEventListener("close", (event) =>
      closes.push((event as CustomEvent<{ reason: string }>).detail),
    );

    el.open = true;
    await settle(host);
    el.close();
    await settle(host);
    expect(closes.at(-1)).toEqual({ reason: "api" });
    expect(document.documentElement.style.overflow).not.toBe("hidden");

    el.open = true;
    await settle(host);
    keydown(el, "Escape");
    await settle(host);
    expect(el.open).toBe(false);
    expect(closes.at(-1)).toEqual({ reason: "escape" });

    el.open = true;
    await settle(host);
    shadow.querySelector<HTMLButtonElement>('[part="close"]')!.click();
    await settle(host);
    expect(closes.at(-1)).toEqual({ reason: "button" });

    el.open = true;
    await settle(host);
    shadow
      .querySelector('[part="backdrop"]')!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    await settle(host);
    expect(closes.at(-1)).toEqual({ reason: "backdrop" });

    el.open = true;
    await settle(host);
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await settle(host);
    expect(closes.at(-1)).toEqual({ reason: "escape" });
    expect(document.documentElement.style.overflow).not.toBe("hidden");
  });

  it("closes with reason drag after a long pointer drag", async () => {
    const host = await mount(drawer());
    const el = host.querySelector("anga-drawer") as AngaDrawer;
    const shadow = shadowOf(el);
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    const handle = shadow.querySelector<HTMLElement>('[part="handle"]')!;
    const closes: Array<{ reason: string }> = [];
    el.addEventListener("close", (event) =>
      closes.push((event as CustomEvent<{ reason: string }>).detail),
    );

    panel.getBoundingClientRect = () =>
      ({ width: 480, height: 400, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 }) as DOMRect;

    el.open = true;
    await settle(host);

    handle.dispatchEvent(pointer("pointerdown", 100));
    handle.dispatchEvent(pointer("pointermove", 300));
    await settle(host);
    expect(panel.style.transform).toBe("translateY(200px)");

    handle.dispatchEvent(pointer("pointerup", 300));
    await settle(host);
    expect(el.open).toBe(false);
    expect(closes.at(-1)).toEqual({ reason: "drag" });
  });

  it("snaps back when the drag is below the threshold", async () => {
    const host = await mount(drawer());
    const el = host.querySelector("anga-drawer") as AngaDrawer;
    const shadow = shadowOf(el);
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    const handle = shadow.querySelector<HTMLElement>('[part="handle"]')!;

    panel.getBoundingClientRect = () =>
      ({ width: 480, height: 400, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 }) as DOMRect;

    el.open = true;
    await settle(host);

    handle.dispatchEvent(pointer("pointerdown", 100));
    handle.dispatchEvent(pointer("pointermove", 150));
    handle.dispatchEvent(pointer("pointerup", 150));
    await settle(host);

    expect(el.open).toBe(true);
    expect(panel.style.transform).toBe("");
  });

  it("blocks user closes when closable is false", async () => {
    const host = await mount(drawer());
    const el = host.querySelector("anga-drawer") as AngaDrawer;

    el.closable = false;
    el.open = true;
    await settle(host);

    keydown(el, "Escape");
    await settle(host);
    expect(el.open).toBe(true);

    el.close();
    await settle(host);
    expect(el.open).toBe(false);
  });
});
