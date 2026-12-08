import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/card/element.ts";
import type { AngaCard } from "../../src/web/card/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-card", () => {
  it("renders the documented regions from slots", async () => {
    const host = await mount(`
      <anga-card variant="elevated" size="lg">
        <span slot="media">IMG</span>
        <h3 slot="title">Quarterly report</h3>
        <p slot="description">Revenue and churn</p>
        <anga-button slot="actions" size="sm">Share</anga-button>
        <p>Body copy</p>
        <anga-button slot="footer">Open</anga-button>
      </anga-card>
    `);
    const el = host.querySelector("anga-card") as AngaCard;
    const shadow = shadowOf(el);

    expect(el.variant).toBe("elevated");
    expect(el.size).toBe("lg");
    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(shadow.querySelector('[part="media"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="header"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="actions"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="footer"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("hides empty regions and reveals them when content arrives", async () => {
    const host = await mount(`<anga-card></anga-card>`);
    const el = host.querySelector("anga-card") as AngaCard;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="header"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="footer"]')?.hasAttribute("hidden")).toBe(true);

    const footer = document.createElement("span");
    footer.slot = "footer";
    footer.textContent = "Late footer";
    el.append(footer);
    await settle(host);
    expect(shadow.querySelector('[part="footer"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("keeps the header when only a title is provided", async () => {
    const host = await mount(`<anga-card><h3 slot="title">Only a title</h3></anga-card>`);
    const el = host.querySelector("anga-card") as AngaCard;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="header"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="title"]')?.hasAttribute("hidden")).toBe(false);
    expect(el.textContent).toContain("Only a title");
  });
});
