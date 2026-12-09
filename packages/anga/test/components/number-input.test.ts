import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/number-input/element.ts";
import type { AngaNumberInput } from "../../src/web/number-input/element.ts";
import { internalsOf } from "../setup.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function inputOf(element: AngaNumberInput): HTMLInputElement {
  return shadowOf(element).querySelector<HTMLInputElement>('[part="input"]')!;
}

describe("anga-number-input", () => {
  it("renders the value and stepper buttons", async () => {
    const host = await mount(`
      <anga-number-input label="Amount" value="12" min="0" max="100" precision="2">
      </anga-number-input>
    `);
    const el = host.querySelector("anga-number-input") as AngaNumberInput;
    const shadow = shadowOf(el);
    const input = inputOf(el);

    expect(el.value).toBe(12);
    expect(input.value).toContain("12");
    expect(input.getAttribute("role")).toBe("spinbutton");
    expect(input.getAttribute("aria-valuenow")).toBe("12");
    expect(input.getAttribute("aria-valuemin")).toBe("0");
    expect(input.getAttribute("aria-valuemax")).toBe("100");

    expect(shadow.querySelector('[part="stepper"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="increment"]')).toBeTruthy();
    expect(shadow.querySelector('[part="decrement"]')).toBeTruthy();
  });

  it("increments with ArrowUp and emits change", async () => {
    const host = await mount(`
      <anga-number-input label="Amount" value="5" min="0" max="100" step="2">
      </anga-number-input>
    `);
    const el = host.querySelector("anga-number-input") as AngaNumberInput;
    const changes: Array<{ value: number }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );

    keydown(inputOf(el), "ArrowUp");
    await settle(host);

    expect(el.value).toBe(7);
    expect(changes.at(-1)).toEqual({ value: 7 });
  });

  it("clamps at max and disables the increment button", async () => {
    const host = await mount(`
      <anga-number-input label="Amount" value="9" min="0" max="10" step="5">
      </anga-number-input>
    `);
    const el = host.querySelector("anga-number-input") as AngaNumberInput;

    keydown(inputOf(el), "ArrowUp");
    await settle(host);
    expect(el.value).toBe(10);

    keydown(inputOf(el), "ArrowUp");
    await settle(host);
    expect(el.value).toBe(10);

    const increment = shadowOf(el).querySelector<HTMLButtonElement>('[part="increment"]')!;
    expect(increment.disabled).toBe(true);
  });

  it("emits input and change with numeric values", async () => {
    const host = await mount(`<anga-number-input label="Amount" value="1"></anga-number-input>`);
    const el = host.querySelector("anga-number-input") as AngaNumberInput;
    const input = inputOf(el);

    const inputs: Array<{ value: number }> = [];
    const changes: Array<{ value: number }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );

    input.value = "42";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await settle(host);
    expect(el.value).toBe(42);
    expect(inputs.at(-1)).toEqual({ value: 42 });

    input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await settle(host);
    expect(changes.at(-1)).toEqual({ value: 42 });
  });

  it("submits the numeric string", async () => {
    const host = await mount(
      `<anga-number-input name="quantity" label="Quantity" value="42"></anga-number-input>`,
    );
    const el = host.querySelector("anga-number-input") as AngaNumberInput;
    const internals = internalsOf(el)!;
    const captured: unknown[] = [];
    internals.setFormValue = (value) => captured.push(value);

    el.value = 7;
    await settle(host);

    expect(captured.at(-1)).toBe("7");
  });
});
