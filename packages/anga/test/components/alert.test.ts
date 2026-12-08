import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/alert/element.ts";
import type { AngaAlert } from "../../src/web/alert/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-alert", () => {
  it("renders a title and body", async () => {
    const host = await mount(`
      <anga-alert variant="warning" title="Heads up" description="Your trial ends soon.">
      </anga-alert>
    `);
    const el = host.querySelector("anga-alert") as AngaAlert;
    const shadow = shadowOf(el);

    expect(el.getAttribute("variant")).toBe("warning");
    expect(shadow.querySelector('[part="root"]')?.getAttribute("role")).toBeNull();
    expect(shadow.querySelector('[part="title"]')?.textContent).toContain("Heads up");
    expect(shadow.querySelector('[part="description"]')?.textContent).toContain("Your trial ends");
    expect(shadow.querySelector('[part="close"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("is a polite live region, and assertive for danger", async () => {
    const host = await mount(`<anga-alert variant="info" live title="Saved"></anga-alert>`);
    const el = host.querySelector("anga-alert") as AngaAlert;
    const shadow = shadowOf(el);

    const root = shadow.querySelector('[part="root"]')!;
    expect(root.getAttribute("role")).toBe("status");
    expect(root.getAttribute("aria-live")).toBe("polite");

    el.variant = "danger";
    await settle(host);
    expect(root.getAttribute("role")).toBe("alert");
    expect(root.getAttribute("aria-live")).toBe("assertive");
  });

  it("emits dismiss from its close button", async () => {
    const host = await mount(`<anga-alert dismissible close-label="Close warning"></anga-alert>`);
    const el = host.querySelector("anga-alert") as AngaAlert;
    const shadow = shadowOf(el);

    const closes: unknown[] = [];
    el.addEventListener("dismiss", (event) => closes.push((event as CustomEvent).detail));

    const button = shadow.querySelector<HTMLButtonElement>('[part="close"]')!;
    expect(button.getAttribute("aria-label")).toBe("Close warning");
    button.click();
    expect(closes).toHaveLength(1);
    expect(el.isConnected).toBe(true);
  });

  it("uses a slotted icon instead of the variant glyph", async () => {
    const host = await mount(`
      <anga-alert title="Custom">
        <span slot="icon">!</span>
      </anga-alert>
    `);
    const el = host.querySelector("anga-alert") as AngaAlert;
    await settle(host);
    expect(shadowOf(el).querySelector('[part="icon"] svg')).toBeNull();
  });

  it("shows actions when they are slotted", async () => {
    const host = await mount(`
      <anga-alert title="Retry">
        <anga-button slot="actions">Try again</anga-button>
      </anga-alert>
    `);
    const el = host.querySelector("anga-alert") as AngaAlert;
    await settle(host);
    expect(shadowOf(el).querySelector('[part="actions"]')?.hasAttribute("hidden")).toBe(false);
  });
});
