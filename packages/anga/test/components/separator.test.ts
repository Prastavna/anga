import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/separator/element.ts";
import type { AngaSeparator } from "../../src/web/separator/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-separator", () => {
  it("is presentational by default", async () => {
    const host = await mount(`<anga-separator></anga-separator>`);
    const el = host.querySelector("anga-separator") as AngaSeparator;
    const shadow = shadowOf(el);

    const root = shadow.querySelector('[part="root"]')!;
    expect(root.getAttribute("role")).toBe("none");
    expect(root.hasAttribute("aria-orientation")).toBe(false);
  });

  it("exposes a real separator when the break matters", async () => {
    const host = await mount(`<anga-separator></anga-separator>`);
    const el = host.querySelector("anga-separator") as AngaSeparator;

    el.decorative = false;
    await settle(host);
    const root = shadowOf(el).querySelector('[part="root"]')!;
    expect(root.getAttribute("role")).toBe("separator");
    expect(root.getAttribute("aria-orientation")).toBe("horizontal");

    el.orientation = "vertical";
    await settle(host);
    expect(root.getAttribute("aria-orientation")).toBe("vertical");
    expect(el.getAttribute("orientation")).toBe("vertical");
  });

  it("renders an inline label with a trailing rule", async () => {
    const host = await mount(`<anga-separator label="Today"></anga-separator>`);
    const el = host.querySelector("anga-separator") as AngaSeparator;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="label"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Today");
    expect(shadow.querySelector('[part="trailing"]')?.hasAttribute("hidden")).toBe(false);
  });
});
