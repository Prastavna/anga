import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/time-input/element.ts";
import type { AngaTimeInput } from "../../src/web/time-input/element.ts";
import { timeInputManifest } from "../../src/web/time-input/manifest.ts";
import { internalsOf } from "../setup.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const inputOf = (el: AngaTimeInput): HTMLInputElement =>
  shadowOf(el).querySelector<HTMLInputElement>('[part="input"]')!;

describe("anga-time-input", () => {
  it("renders a native time input with min, max, step and description wiring", async () => {
    const host = await mount(`
      <anga-time-input
        name="meeting"
        label="Meeting"
        value="09:30"
        min="08:00"
        max="18:00"
        step="60"
        hint="Hint"
        error="Error"
      ></anga-time-input>
    `);
    const el = host.querySelector("anga-time-input") as AngaTimeInput;
    const shadow = shadowOf(el);
    const input = inputOf(el);

    expect(input.type).toBe("time");
    expect(input.value).toBe("09:30");
    expect(input.min).toBe("08:00");
    expect(input.max).toBe("18:00");
    expect(input.step).toBe("60");
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Meeting");
    expect(el.value).toBe("09:30");

    const hintId = shadow.querySelector<HTMLElement>('[part="hint"]')!.id;
    const errorId = shadow.querySelector<HTMLElement>('[part="error"]')!.id;
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain(hintId);
    expect(describedBy).toContain(errorId);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("renders every documented part", async () => {
    const host = await mount(`<anga-time-input label="Label" value="09:30"></anga-time-input>`);
    const el = host.querySelector("anga-time-input") as AngaTimeInput;
    const shadow = shadowOf(el);

    for (const part of timeInputManifest.parts) {
      expect(shadow.querySelector(`[part~="${part.name}"]`), `part="${part.name}"`).toBeTruthy();
    }
  });

  it("empties the value from the clear button", async () => {
    const host = await mount(
      `<anga-time-input label="Meeting" value="09:30" clearable></anga-time-input>`,
    );
    const el = host.querySelector("anga-time-input") as AngaTimeInput;
    const shadow = shadowOf(el);
    const input = inputOf(el);
    const clear = shadow.querySelector<HTMLButtonElement>('[part="clear"]')!;

    const inputs: Array<{ value: string }> = [];
    const changes: Array<{ value: string }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    expect(clear.hasAttribute("hidden")).toBe(false);
    clear.click();
    await settle(host);

    expect(el.value).toBe("");
    expect(input.value).toBe("");
    expect(inputs.at(-1)).toEqual({ value: "" });
    expect(changes.at(-1)).toEqual({ value: "" });
    expect(clear.hasAttribute("hidden")).toBe(true);
  });

  it("emits input and change with the native value", async () => {
    const host = await mount(`<anga-time-input label="Meeting" value="09:30"></anga-time-input>`);
    const el = host.querySelector("anga-time-input") as AngaTimeInput;
    const input = inputOf(el);

    const inputs: Array<{ value: string }> = [];
    const changes: Array<{ value: string }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    input.value = "10:15";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await settle(host);
    expect(el.value).toBe("10:15");
    expect(inputs.at(-1)).toEqual({ value: "10:15" });

    input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await settle(host);
    expect(changes.at(-1)).toEqual({ value: "10:15" });
  });

  it("submits the value as the form value", async () => {
    const host = await mount(
      `<anga-time-input name="meeting" label="Meeting" value="09:30"></anga-time-input>`,
    );
    const el = host.querySelector("anga-time-input") as AngaTimeInput;
    const internals = internalsOf(el);
    if (!internals) throw new Error("ElementInternals shim is missing");

    const values: Array<string | null> = [];
    internals.setFormValue = (value) => {
      values.push(value as string | null);
    };

    el.value = "11:45";
    await settle(host);
    expect(values.at(-1)).toBe("11:45");
  });

  it("requires a value before the form can submit", async () => {
    const host = await mount(`<anga-time-input label="Meeting" required></anga-time-input>`);
    const el = host.querySelector("anga-time-input") as AngaTimeInput;

    await settle(host);
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);

    el.value = "09:30";
    await settle(host);
    expect(el.validity?.valueMissing).toBe(false);
    expect(el.checkValidity()).toBe(true);
  });

  it("disables the native input", async () => {
    const host = await mount(`<anga-time-input label="Meeting" disabled></anga-time-input>`);
    const el = host.querySelector("anga-time-input") as AngaTimeInput;
    const input = inputOf(el);

    expect(el.hasAttribute("disabled")).toBe(true);
    expect(input.disabled).toBe(true);
  });
});
