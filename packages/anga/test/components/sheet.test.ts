import { afterEach, describe, expect, it } from "vite-plus/test";
import "../../src/web/sheet/element.ts";
import type { AngaSheet } from "../../src/web/sheet/element.ts";
import { cleanup, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function dialogOf(el: AngaSheet): HTMLDialogElement {
  return shadowOf(el).querySelector("dialog")!;
}

function recordClose(el: AngaSheet): unknown[] {
  const events: unknown[] = [];
  el.addEventListener("close", (event) => events.push((event as CustomEvent).detail));
  return events;
}

describe("anga-sheet", () => {
  it("renders the panel, the header and every documented part", async () => {
    const host = await mount(`
      <anga-sheet open side="left" size="lg" label="Filters">
        <h2 slot="title">Filters</h2>
        <p>Body</p>
      </anga-sheet>
    `);
    const el = host.querySelector("anga-sheet") as AngaSheet;
    const shadow = shadowOf(el);

    expect(el.open).toBe(true);
    expect(el.getAttribute("side")).toBe("left");
    expect(el.getAttribute("size")).toBe("lg");
    expect(dialogOf(el).open).toBe(true);
    expect(dialogOf(el).getAttribute("aria-label")).toBe("Filters");

    for (const part of [
      "dialog",
      "panel",
      "header",
      "title",
      "body",
      "footer",
      "close",
      "backdrop",
    ]) {
      expect(shadow.querySelector(`[part~="${part}"]`), part).toBeTruthy();
    }
    expect(shadow.querySelector('[part="title"]')!.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="footer"]')!.hasAttribute("hidden")).toBe(true);
  });

  it("locks page scroll while open", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;

    expect(document.documentElement.style.overflow).toBe("hidden");
    el.close();
    await settle(host);
    expect(document.documentElement.style.overflow).not.toBe("hidden");
  });

  it("reflects side changes", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;

    expect(el.getAttribute("side")).toBe("right");
    el.side = "bottom";
    await settle(host);
    expect(el.getAttribute("side")).toBe("bottom");
  });

  it("closes from the close button", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;
    const closes = recordClose(el);

    shadowOf(el).querySelector<HTMLButtonElement>('[part="close"]')!.click();
    await settle(host);

    expect(closes).toEqual([{ reason: "button" }]);
    expect(el.open).toBe(false);
    expect(dialogOf(el).open).toBe(false);
  });

  it("closes with reason escape", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;
    const closes = recordClose(el);

    keydown(el, "Escape");
    await settle(host);
    expect(closes).toEqual([{ reason: "escape" }]);
    expect(el.open).toBe(false);
  });

  it("closes on a backdrop click only when closable", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;
    const closes = recordClose(el);

    shadowOf(el).querySelector<HTMLElement>('[part="backdrop"]')!.click();
    await settle(host);
    expect(closes).toEqual([{ reason: "backdrop" }]);

    el.open = true;
    el.closable = false;
    await settle(host);
    expect(shadowOf(el).querySelector('[part="close"]')!.hasAttribute("hidden")).toBe(true);

    shadowOf(el).querySelector<HTMLElement>('[part="backdrop"]')!.click();
    await settle(host);
    expect(el.open).toBe(true);
    expect(closes).toHaveLength(1);
  });

  it("emits reason api from close()", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;
    const closes = recordClose(el);

    el.close();
    await settle(host);
    expect(closes).toEqual([{ reason: "api" }]);
  });

  it("emits nothing for a programmatic open=false", async () => {
    const host = await mount(`<anga-sheet open label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;
    const closes = recordClose(el);

    el.open = false;
    await settle(host);
    expect(closes).toHaveLength(0);
    expect(dialogOf(el).open).toBe(false);
  });

  it("restores focus to the previously focused element", async () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Open";
    document.body.append(trigger);
    trigger.focus();

    const host = await mount(`<anga-sheet label="Filters"></anga-sheet>`);
    const el = host.querySelector("anga-sheet") as AngaSheet;

    el.open = true;
    await settle(host);
    el.close();
    await settle(host);

    expect(document.activeElement).toBe(trigger);
  });
});
