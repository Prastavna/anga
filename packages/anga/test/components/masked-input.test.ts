import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/masked-input/element.ts";
import type { AngaMaskedInput } from "../../src/web/masked-input/element.ts";
import { maskedInputManifest } from "../../src/web/masked-input/manifest.ts";
import { internalsOf } from "../setup.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const inputOf = (el: AngaMaskedInput): HTMLInputElement =>
  shadowOf(el).querySelector<HTMLInputElement>('[part="input"]')!;

const dispatchInput = (input: HTMLInputElement): void => {
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
};

const typeText = async (
  host: HTMLElement,
  input: HTMLInputElement,
  text: string,
): Promise<void> => {
  for (const char of text) {
    input.value = `${input.value}${char}`;
    dispatchInput(input);
    await settle(host);
  }
};

describe("anga-masked-input", () => {
  it("renders every documented part and the mask attributes", async () => {
    const host = await mount(`
      <anga-masked-input
        name="phone"
        label="Phone"
        mask="999-999-9999"
        value="555-123-4567"
        hint="Hint"
        error="Error"
      ></anga-masked-input>
    `);
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const shadow = shadowOf(el);
    const input = inputOf(el);

    for (const part of maskedInputManifest.parts) {
      expect(shadow.querySelector(`[part~="${part.name}"]`), `part="${part.name}"`).toBeTruthy();
    }

    expect(input.value).toBe("555-123-4567");
    expect(input.name).toBe("phone");
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Phone");
    expect(input.getAttribute("aria-invalid")).toBe("true");

    const hintId = shadow.querySelector<HTMLElement>('[part="hint"]')!.id;
    expect(input.getAttribute("aria-describedby")).toContain(hintId);
  });

  it("formats characters as they are typed and rejects extra ones", async () => {
    const host = await mount(
      `<anga-masked-input label="Phone" mask="999-999-9999"></anga-masked-input>`,
    );
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const input = inputOf(el);

    const inputs: Array<{ value: string }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    await typeText(host, input, "5551234567");

    expect(el.value).toBe("555-123-4567");
    expect(input.value).toBe("555-123-4567");
    expect(inputs.at(-1)).toEqual({ value: "555-123-4567" });

    await typeText(host, input, "8");
    expect(el.value).toBe("555-123-4567");
    expect(input.value).toBe("555-123-4567");
  });

  it("applies a mask with letter and alphanumeric tokens", async () => {
    const host = await mount(
      `<anga-masked-input label="Code" mask="AA-99-SS"></anga-masked-input>`,
    );
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const input = inputOf(el);

    input.value = "ab12c";
    dispatchInput(input);
    await settle(host);

    expect(el.value).toBe("ab-12-c");
  });

  it("formats pasted text and keeps the caret", async () => {
    const host = await mount(
      `<anga-masked-input label="Phone" mask="999-999-9999"></anga-masked-input>`,
    );
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const input = inputOf(el);

    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", {
      value: { getData: () => "555-123-4567" },
    });
    input.dispatchEvent(paste);
    await settle(host);

    expect(el.value).toBe("555-123-4567");
    expect(input.value).toBe("555-123-4567");
  });

  it("reformats after a backspace", async () => {
    const host = await mount(
      `<anga-masked-input label="Phone" mask="999-999-9999" value="555-123-4567"></anga-masked-input>`,
    );
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const input = inputOf(el);

    input.value = "555-123-456";
    dispatchInput(input);
    await settle(host);

    expect(el.value).toBe("555-123-456");
    expect(input.value).toBe("555-123-456");
  });

  it("emits change with the formatted value", async () => {
    const host = await mount(
      `<anga-masked-input label="Phone" mask="999-999-9999" value="555-123-4567"></anga-masked-input>`,
    );
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const input = inputOf(el);

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await settle(host);

    expect(changes.at(-1)).toEqual({ value: "555-123-4567" });
  });

  it("submits the masked or unmasked value according to unmask", async () => {
    const host = await mount(`
      <anga-masked-input
        name="phone"
        label="Phone"
        mask="999-999-9999"
        value="555-123-4567"
      ></anga-masked-input>
    `);
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const internals = internalsOf(el);
    if (!internals) throw new Error("ElementInternals shim is missing");

    const values: Array<string | null> = [];
    internals.setFormValue = (value) => {
      values.push(value as string | null);
    };

    el.unmask = false;
    await settle(host);
    expect(values.at(-1)).toBe("555-123-4567");

    el.unmask = true;
    await settle(host);
    expect(values.at(-1)).toBe("5551234567");
  });

  it("requires at least one entered character", async () => {
    const host = await mount(
      `<anga-masked-input label="Phone" mask="999-999-9999" required></anga-masked-input>`,
    );
    const el = host.querySelector("anga-masked-input") as AngaMaskedInput;
    const input = inputOf(el);

    await settle(host);
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);

    input.value = "5";
    dispatchInput(input);
    await settle(host);
    expect(el.validity?.valueMissing).toBe(false);
    expect(el.checkValidity()).toBe(true);
  });
});
