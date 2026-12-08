import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/empty/element.ts";
import type { AngaEmpty } from "../../src/web/empty/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-empty", () => {
  it("renders a title and description from props", async () => {
    const host = await mount(`
      <anga-empty
        title="No projects yet"
        description="Create a project to start tracking work."
      ></anga-empty>
    `);
    const el = host.querySelector("anga-empty") as AngaEmpty;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="title"]')?.textContent).toContain("No projects yet");
    expect(shadow.querySelector('[part="description"]')?.textContent).toContain("Create a project");
    expect(shadow.querySelector('[part="icon"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("adds actions and an icon when slotted", async () => {
    const host = await mount(`
      <anga-empty title="Empty" bordered>
        <span slot="icon">[]</span>
        <anga-button slot="actions">Create</anga-button>
      </anga-empty>
    `);
    const el = host.querySelector("anga-empty") as AngaEmpty;
    const shadow = shadowOf(el);

    expect(el.bordered).toBe(true);
    expect(shadow.querySelector('[part="icon"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="actions"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("prefers slotted title and description", async () => {
    const host = await mount(`
      <anga-empty>
        <h3 slot="title">Custom title</h3>
        <p slot="description">Custom body</p>
      </anga-empty>
    `);
    const el = host.querySelector("anga-empty") as AngaEmpty;
    const shadow = shadowOf(el);

    await settle(host);
    expect(shadow.querySelector('[part="title"]')).toBeTruthy();
    expect(el.textContent).toContain("Custom title");
    expect(el.textContent).toContain("Custom body");
  });
});
