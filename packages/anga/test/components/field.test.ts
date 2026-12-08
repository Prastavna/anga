import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/field/element.ts";
import type { AngaField } from "../../src/web/field/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-field", () => {
  it("wires the first control to its label, hint and error", async () => {
    const host = await mount(`
      <anga-field label="Email" hint="Use a work address" error="Enter an email" required>
        <input />
      </anga-field>
    `);
    const el = host.querySelector("anga-field") as AngaField;
    const control = el.querySelector("input")!;
    const shadow = shadowOf(el);

    expect(control.getAttribute("aria-label")).toBe("Email");
    expect(control.getAttribute("aria-invalid")).toBe("true");
    expect(control.getAttribute("aria-required")).toBe("true");

    // Prop text lives in the shadow root, so it travels as a description
    // instead of a cross-root IDREF.
    const description = control.getAttribute("aria-description") ?? "";
    expect(description).toContain("Use a work address");
    expect(description).toContain("Enter an email");
  });

  it("keeps an author-provided aria-describedby", async () => {
    const host = await mount(`
      <anga-field hint="Use a work address">
        <input aria-describedby="author-note" />
      </anga-field>
    `);
    const el = host.querySelector("anga-field") as AngaField;
    const control = el.querySelector("input")!;

    const describedBy = (control.getAttribute("aria-describedby") ?? "").split(/\s+/);
    expect(describedBy).toContain("author-note");
    expect(control.getAttribute("aria-description")).toContain("Use a work address");
  });

  it("focuses the control when the label is clicked", async () => {
    const host = await mount(`
      <anga-field label="Name"><input /></anga-field>
    `);
    const el = host.querySelector("anga-field") as AngaField;
    const control = el.querySelector("input")!;

    shadowOf(el).querySelector<HTMLElement>('[part="label"]')!.click();
    expect(document.activeElement).toBe(control);
  });

  it("clears the wiring when the control leaves", async () => {
    const host = await mount(`
      <anga-field label="Name" hint="Full name" required><input /></anga-field>
    `);
    const el = host.querySelector("anga-field") as AngaField;
    const control = el.querySelector("input")!;

    control.remove();
    await settle(host);

    expect(control.hasAttribute("aria-label")).toBe(false);
    expect(control.hasAttribute("aria-invalid")).toBe(false);
    expect(control.hasAttribute("aria-required")).toBe(false);
    expect(control.hasAttribute("aria-describedby")).toBe(false);
    expect(control.hasAttribute("aria-description")).toBe(false);
  });

  it("detects label and hint content from slots", async () => {
    const host = await mount(`
      <anga-field>
        <span slot="label">Custom label</span>
        <span slot="hint">Custom hint</span>
        <input />
      </anga-field>
    `);
    const el = host.querySelector("anga-field") as AngaField;
    const shadow = shadowOf(el);
    const control = el.querySelector("input")!;
    const hint = el.querySelector<HTMLElement>('[slot="hint"]')!;

    expect(shadow.querySelector('[part="label"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="hint"]')?.hasAttribute("hidden")).toBe(false);
    expect(control.getAttribute("aria-label")).toBeNull();
    expect(hint.id).toBeTruthy();
    expect((control.getAttribute("aria-describedby") ?? "").split(/\s+/)).toContain(hint.id);
  });
});
