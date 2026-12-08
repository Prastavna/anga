import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/label/element.ts";
import type { AngaLabel } from "../../src/web/label/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-label", () => {
  it("forwards a click to the control named by for", async () => {
    const host = await mount(`
      <anga-label for="field">Email</anga-label>
      <input id="field" />
    `);
    const el = host.querySelector("anga-label") as AngaLabel;
    const control = host.querySelector<HTMLInputElement>("#field")!;

    const label = shadowOf(el).querySelector<HTMLLabelElement>('[part="label"]')!;
    expect(label.getAttribute("for")).toBe("field");
    expect(el.textContent).toContain("Email");

    label.click();
    expect(document.activeElement).toBe(control);
  });

  it("marks a required field", async () => {
    const host = await mount(`<anga-label for="x" required>Name</anga-label>`);
    const el = host.querySelector("anga-label") as AngaLabel;
    const marker = shadowOf(el).querySelector('[part="required"]')!;

    expect(el.required).toBe(true);
    expect(marker.hasAttribute("hidden")).toBe(false);
    expect(marker.getAttribute("aria-hidden")).toBe("true");
  });

  it("does not move focus when disabled", async () => {
    const host = await mount(`
      <anga-label for="field2" disabled>Locked</anga-label>
      <input id="field2" />
    `);
    const el = host.querySelector("anga-label") as AngaLabel;
    const control = host.querySelector<HTMLInputElement>("#field2")!;

    shadowOf(el).querySelector<HTMLLabelElement>('[part="label"]')!.click();
    expect(document.activeElement).not.toBe(control);
    expect(shadowOf(el).querySelector('[part="label"]')?.getAttribute("aria-disabled")).toBe(
      "true",
    );
  });
});
