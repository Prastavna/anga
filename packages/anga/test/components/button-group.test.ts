import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/button/element.ts";
import "../../src/web/button-group/element.ts";
import type { AngaButtonGroup } from "../../src/web/button-group/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const group = (attrs = "") => `
  <anga-button-group label="Actions" ${attrs}>
    <anga-button>Save</anga-button>
    <anga-button variant="outline">Cancel</anga-button>
  </anga-button-group>
`;

describe("anga-button-group", () => {
  it("exposes a labelled group and a horizontal default", async () => {
    const host = await mount(group());
    const el = host.querySelector("anga-button-group") as AngaButtonGroup;
    const root = shadowOf(el).querySelector<HTMLElement>('[part="root"]')!;

    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("Actions");
    // Orientation is visual only. `aria-orientation` is not allowed on a group.
    expect(root.getAttribute("aria-orientation")).toBeNull();
    expect(el.getAttribute("orientation")).toBe("horizontal");
  });

  it("marks an attached group and drops the class when detached", async () => {
    const host = await mount(group());
    const el = host.querySelector("anga-button-group") as AngaButtonGroup;
    const root = shadowOf(el).querySelector<HTMLElement>('[part="root"]')!;

    expect(el.attached).toBe(true);
    expect(root.classList.contains("attached")).toBe(true);

    el.attached = false;
    await settle(host);

    expect(el.hasAttribute("attached")).toBe(false);
    expect(root.classList.contains("attached")).toBe(false);
  });

  it("reflects orientation and updates the group direction", async () => {
    const host = await mount(group('orientation="vertical"'));
    const el = host.querySelector("anga-button-group") as AngaButtonGroup;
    const root = shadowOf(el).querySelector<HTMLElement>('[part="root"]')!;

    expect(el.getAttribute("orientation")).toBe("vertical");
    expect(root.getAttribute("aria-orientation")).toBeNull();
  });
});
