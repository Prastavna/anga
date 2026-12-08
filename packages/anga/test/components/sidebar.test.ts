import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/sidebar/element.ts";
import type { AngaSidebar } from "../../src/web/sidebar/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-sidebar", () => {
  it("renders a labelled landmark with the documented regions", async () => {
    const host = await mount(`
      <anga-sidebar label="Workspace">
        <span slot="header">ANGA</span>
        <nav aria-label="Main">Links</nav>
        <span slot="footer">Settings</span>
      </anga-sidebar>
    `);
    const el = host.querySelector("anga-sidebar") as AngaSidebar;
    const shadow = shadowOf(el);

    const root = shadow.querySelector('[part="root"]')!;
    expect(root.localName).toBe("aside");
    expect(root.getAttribute("aria-label")).toBe("Workspace");
    expect(shadow.querySelector('[part="header"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="content"]')).toBeTruthy();
    expect(shadow.querySelector('[part="footer"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="toggle"]')?.getAttribute("aria-expanded")).toBe("true");
  });

  it("toggles the collapsed state and emits toggle", async () => {
    const host = await mount(`<anga-sidebar><nav>Links</nav></anga-sidebar>`);
    const el = host.querySelector("anga-sidebar") as AngaSidebar;
    const toggle = shadowOf(el).querySelector<HTMLButtonElement>('[part="toggle"]')!;

    const events: Array<{ collapsed: boolean }> = [];
    el.addEventListener("toggle", (event) =>
      events.push((event as unknown as CustomEvent<{ collapsed: boolean }>).detail),
    );

    toggle.click();
    await settle(host);
    expect(el.collapsed).toBe(true);
    expect(el.hasAttribute("collapsed")).toBe(true);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(events.at(-1)).toEqual({ collapsed: true });

    toggle.click();
    await settle(host);
    expect(el.collapsed).toBe(false);
    expect(events.at(-1)).toEqual({ collapsed: false });
  });

  it("removes the toggle when collapsible is none", async () => {
    const host = await mount(`<anga-sidebar collapsible="none"></anga-sidebar>`);
    const el = host.querySelector("anga-sidebar") as AngaSidebar;
    expect(shadowOf(el).querySelector('[part="toggle"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("hides the content but keeps the toggle rail in off-canvas mode", async () => {
    const host = await mount(`
      <anga-sidebar collapsible="offcanvas" collapsed>
        <nav>Links</nav>
      </anga-sidebar>
    `);
    const el = host.querySelector("anga-sidebar") as AngaSidebar;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="content"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="toggle"]')?.hasAttribute("hidden")).toBe(false);
    expect(el.collapsed).toBe(true);
  });

  it("reflects side and sticky", async () => {
    const host = await mount(`<anga-sidebar side="right" sticky></anga-sidebar>`);
    const el = host.querySelector("anga-sidebar") as AngaSidebar;
    expect(el.getAttribute("side")).toBe("right");
    expect(el.hasAttribute("sticky")).toBe(true);
  });
});
