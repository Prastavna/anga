import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/slider/element.ts";
import type { AngaSlider } from "../../src/web/slider/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-slider", () => {
  it("renders a native range with label, hint and value", async () => {
    const host = await mount(`
      <anga-slider label="Volume" hint="Set the level" value="40" show-value>
      </anga-slider>
    `);
    const el = host.querySelector("anga-slider") as AngaSlider;
    const shadow = shadowOf(el);
    const input = shadow.querySelector<HTMLInputElement>('input[type="range"]')!;

    expect(el.value).toBe(40);
    expect(input.value).toBe("40");
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Volume");

    const hintId = shadow.querySelector<HTMLElement>('[part="hint"]')!.id;
    expect(input.getAttribute("aria-describedby")).toContain(hintId);

    const value = shadow.querySelector<HTMLElement>('[part="value"]')!;
    expect(value.hasAttribute("hidden")).toBe(false);
    expect(value.textContent).toContain("40");

    el.showValue = false;
    await settle(host);
    expect(value.hasAttribute("hidden")).toBe(true);
  });

  it("emits input and change with numeric values", async () => {
    const host = await mount(`<anga-slider label="Volume" value="40"></anga-slider>`);
    const el = host.querySelector("anga-slider") as AngaSlider;
    const input = shadowOf(el).querySelector<HTMLInputElement>('input[type="range"]')!;

    const inputs: Array<{ value: number }> = [];
    const changes: Array<{ value: number }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );

    input.value = "60";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await settle(host);
    expect(el.value).toBe(60);
    expect(inputs.at(-1)).toEqual({ value: 60 });

    input.value = "75";
    input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await settle(host);
    expect(el.value).toBe(75);
    expect(changes.at(-1)).toEqual({ value: 75 });
  });

  it("exposes valueText as aria-valuetext", async () => {
    const host = await mount(`
      <anga-slider label="Volume" value="40" value-text="40 percent"></anga-slider>
    `);
    const el = host.querySelector("anga-slider") as AngaSlider;
    const input = shadowOf(el).querySelector<HTMLInputElement>('input[type="range"]')!;

    expect(input.getAttribute("aria-valuetext")).toBe("40 percent");

    el.showValue = true;
    el.valueText = "";
    await settle(host);
    expect(input.getAttribute("aria-valuetext")).toBe("40");
  });

  it("is only invalid for out-of-range values, not for required", async () => {
    const host = await mount(`<anga-slider label="Volume" max="100" value="50"></anga-slider>`);
    const el = host.querySelector("anga-slider") as AngaSlider;

    el.value = 150;
    await settle(host);
    expect(el.validity?.rangeOverflow).toBe(true);
    expect(el.checkValidity()).toBe(false);

    el.value = 50;
    el.required = true;
    await settle(host);
    expect(el.validity?.valueMissing).toBe(false);
    expect(el.validity?.rangeOverflow).toBe(false);
    expect(el.checkValidity()).toBe(true);
  });

  it("disables the native control", async () => {
    const host = await mount(`<anga-slider label="Volume" disabled></anga-slider>`);
    const el = host.querySelector("anga-slider") as AngaSlider;
    const input = shadowOf(el).querySelector<HTMLInputElement>('input[type="range"]')!;

    expect(el.hasAttribute("disabled")).toBe(true);
    expect(input.disabled).toBe(true);
  });
});
