import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/badge/element.ts";
import type { AngaBadge } from "../../src/web/badge/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-badge", () => {
  it("renders text and reflects the variant", async () => {
    const host = await mount(`<anga-badge variant="success">Deployed</anga-badge>`);
    const el = host.querySelector("anga-badge") as AngaBadge;
    const shadow = shadowOf(el);

    expect(el.variant).toBe("success");
    expect(el.getAttribute("variant")).toBe("success");
    expect(shadow.querySelector('[part="label"]')).toBeTruthy();
    expect(el.textContent).toContain("Deployed");
    expect(shadow.querySelector('[part="dot"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("shows a decorative dot and an optional icon", async () => {
    const host = await mount(`
      <anga-badge dot pill>
        <span slot="icon">*</span>
        New
      </anga-badge>
    `);
    const el = host.querySelector("anga-badge") as AngaBadge;
    const shadow = shadowOf(el);

    expect(el.pill).toBe(true);
    const dot = shadow.querySelector('[part="dot"]')!;
    expect(dot.hasAttribute("hidden")).toBe(false);
    expect(dot.getAttribute("aria-hidden")).toBe("true");
    expect(shadow.querySelector('[part="icon"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("keeps the icon hidden until content is assigned", async () => {
    const host = await mount(`<anga-badge>Draft</anga-badge>`);
    const el = host.querySelector("anga-badge") as AngaBadge;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="icon"]')?.hasAttribute("hidden")).toBe(true);

    const icon = document.createElement("span");
    icon.slot = "icon";
    icon.textContent = "!";
    el.append(icon);
    await settle(host);
    expect(shadow.querySelector('[part="icon"]')?.hasAttribute("hidden")).toBe(false);
  });
});
