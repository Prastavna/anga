import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/date-picker/element.ts";
import type { AngaDatePicker } from "../../src/web/date-picker/element.ts";
import { datePickerManifest } from "../../src/web/date-picker/manifest.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const dayButton = (root: ShadowRoot, day: string): HTMLButtonElement => {
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('td[part~="day"]:not([part~="outside"]) button'),
  );
  const button = buttons.find((candidate) => candidate.textContent?.trim() === day);
  if (!button) throw new Error(`day ${day} not found`);
  return button;
};

describe("anga-date-picker", () => {
  it("renders every documented part from default props", async () => {
    const host = await mount(`<anga-date-picker></anga-date-picker>`);
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);

    for (const part of datePickerManifest.parts) {
      expect(shadow.querySelector(`[part~="${part.name}"]`), `part="${part.name}"`).toBeTruthy();
    }
  });

  it("shows the formatted value and opens the calendar panel", async () => {
    const host = await mount(
      `<anga-date-picker label="Start date" value="2026-12-15"></anga-date-picker>`,
    );
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Start date");
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("2026");
    expect(el.value).toBe("2026-12-15");

    const trigger = shadow.querySelector<HTMLButtonElement>('[part="button"]')!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await settle(host);

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="calendar"]')).toBeTruthy();
  });

  it("selects a day, closes the panel and emits change", async () => {
    const host = await mount(
      `<anga-date-picker label="Start date" value="2026-12-15"></anga-date-picker>`,
    );
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail);
    });

    shadow.querySelector<HTMLButtonElement>('[part="button"]')!.click();
    await settle(host);

    const calendar = shadow.querySelector("anga-calendar")!;
    dayButton(shadowOf(calendar as HTMLElement), "20").click();
    await settle(host);

    expect(el.value).toBe("2026-12-20");
    expect(changes.at(-1)).toEqual({ value: "2026-12-20" });
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("selects a month with month precision", async () => {
    const host = await mount(
      `<anga-date-picker
        label="Billing month"
        precision="month"
        value="2026-12-15"
        locale="en-US"
      ></anga-date-picker>`,
    );
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail);
    });

    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("Dec");
    const calendar = shadow.querySelector("anga-calendar") as HTMLElement & {
      view: string;
      precision: string;
    };
    expect(calendar.precision).toBe("month");
    expect(calendar.view).toBe("month");

    shadow.querySelector<HTMLButtonElement>('[part="button"]')!.click();
    await settle(host);

    shadowOf(calendar)
      .querySelector<HTMLButtonElement>('button[data-month-value="2026-03"]')!
      .click();
    await settle(host);

    expect(el.value).toBe("2026-03");
    expect(changes.at(-1)).toEqual({ value: "2026-03" });
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("selects a year with year precision", async () => {
    const host = await mount(
      `<anga-date-picker
        label="Fiscal year"
        precision="year"
        value="2026-12-15"
        locale="en-US"
      ></anga-date-picker>`,
    );
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail);
    });

    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("2026");
    const calendar = shadow.querySelector("anga-calendar") as HTMLElement & {
      view: string;
      precision: string;
    };
    expect(calendar.precision).toBe("year");
    expect(calendar.view).toBe("year");

    shadow.querySelector<HTMLButtonElement>('[part="button"]')!.click();
    await settle(host);

    shadowOf(calendar).querySelector<HTMLButtonElement>('button[data-year-value="2021"]')!.click();
    await settle(host);

    expect(el.value).toBe("2021");
    expect(changes.at(-1)).toEqual({ value: "2021" });
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("uses a placeholder that matches the precision", async () => {
    const monthHost = await mount(
      `<anga-date-picker label="Month" precision="month"></anga-date-picker>`,
    );
    const monthEl = monthHost.querySelector("anga-date-picker") as AngaDatePicker;
    expect(shadowOf(monthEl).querySelector('[part="value"]')?.textContent).toContain(
      "Pick a month",
    );

    const yearHost = await mount(
      `<anga-date-picker label="Year" precision="year"></anga-date-picker>`,
    );
    const yearEl = yearHost.querySelector("anga-date-picker") as AngaDatePicker;
    expect(shadowOf(yearEl).querySelector('[part="value"]')?.textContent).toContain("Pick a year");
  });

  it("clears the value and emits change", async () => {
    const host = await mount(
      `<anga-date-picker label="Start date" value="2026-12-15"></anga-date-picker>`,
    );
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail);
    });

    const clear = shadow.querySelector<HTMLButtonElement>('[part="clear"]')!;
    expect(clear.hasAttribute("hidden")).toBe(false);
    clear.click();
    await settle(host);

    expect(el.value).toBe("");
    expect(changes.at(-1)).toEqual({ value: "" });
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("Pick a date");
  });

  it("is invalid when required and empty", async () => {
    const host = await mount(`<anga-date-picker label="Start date" required></anga-date-picker>`);
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;

    await settle(host);
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
    expect(shadowOf(el).querySelector('[part="button"]')?.getAttribute("aria-invalid")).toBeNull();

    el.value = "2026-12-15";
    await settle(host);
    expect(el.validity?.valueMissing).toBe(false);
    expect(el.checkValidity()).toBe(true);
  });

  it("closes on Escape", async () => {
    const host = await mount(`<anga-date-picker label="Start date"></anga-date-picker>`);
    const el = host.querySelector("anga-date-picker") as AngaDatePicker;
    const shadow = shadowOf(el);

    shadow.querySelector<HTMLButtonElement>('[part="button"]')!.click();
    await settle(host);
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(false);

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }),
    );
    await settle(host);
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
  });
});
