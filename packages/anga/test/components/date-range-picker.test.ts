import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/date-range-picker/element.ts";
import type { AngaCalendar } from "../../src/web/calendar/element.ts";
import type { AngaDateRangePicker } from "../../src/web/date-range-picker/element.ts";
import { dateRangePickerManifest } from "../../src/web/date-range-picker/manifest.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function calendars(shadow: ShadowRoot): AngaCalendar[] {
  return Array.from(shadow.querySelectorAll<AngaCalendar>("anga-calendar"));
}

function day(calendar: AngaCalendar, iso: string): HTMLButtonElement {
  const button = shadowOf(calendar).querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`);
  if (!button) throw new Error(`day ${iso} not found`);
  return button;
}

function month(calendar: AngaCalendar, iso: string): HTMLButtonElement {
  const button = shadowOf(calendar).querySelector<HTMLButtonElement>(
    `button[data-month-value="${iso}"]`,
  );
  if (!button) throw new Error(`month ${iso} not found`);
  return button;
}

function year(calendar: AngaCalendar, value: string): HTMLButtonElement {
  const button = shadowOf(calendar).querySelector<HTMLButtonElement>(
    `button[data-year-value="${value}"]`,
  );
  if (!button) throw new Error(`year ${value} not found`);
  return button;
}

function cell(calendar: AngaCalendar, iso: string): HTMLTableCellElement {
  return day(calendar, iso).closest("td") as HTMLTableCellElement;
}

async function open(host: HTMLDivElement): Promise<{
  el: AngaDateRangePicker;
  shadow: ShadowRoot;
}> {
  const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;
  const shadow = shadowOf(el);
  shadow.querySelector<HTMLButtonElement>('[part="button"]')!.click();
  await settle(host);
  return { el, shadow };
}

describe("anga-date-range-picker", () => {
  it("renders every documented part from default props", async () => {
    const host = await mount(`<anga-date-range-picker></anga-date-range-picker>`);
    const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;
    const shadow = shadowOf(el);

    for (const part of dateRangePickerManifest.parts) {
      expect(shadow.querySelector(`[part~="${part.name}"]`), `part="${part.name}"`).toBeTruthy();
    }
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("Pick a date range");
  });

  it("opens one month panel by default and two with months=2", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08" value="2026-12-10/2026-12-14"></anga-date-range-picker>`,
    );
    const { shadow } = await open(host);
    const [primary] = calendars(shadow);
    expect(calendars(shadow)).toHaveLength(1);
    expect(primary.month).toBe("2026-12");

    const host2 = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08" months="2" value="2026-12-10/2026-12-14"></anga-date-range-picker>`,
    );
    const opened = await open(host2);
    const pair = calendars(opened.shadow);
    expect(pair).toHaveLength(2);
    expect(pair[0].month).toBe("2026-12");
    expect(pair[1].month).toBe("2027-01");
    expect(shadowOf(pair[1]).querySelector('button[part="title"]')).toBeNull();
  });

  it("opens at the pinned today when there is no value", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2024-03-15"></anga-date-range-picker>`,
    );
    const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;
    expect(calendars(shadowOf(el))[0].month).toBe("2024-03");
  });

  it("selects a day range, paints it and closes", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08" locale="en-GB"></anga-date-range-picker>`,
    );
    const { el, shadow } = await open(host);
    const changes: Array<{ value: string; start: string; end: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string; start: string; end: string }>).detail);
    });

    const calendar = calendars(shadow)[0];
    day(calendar, "2026-12-10").click();
    await settle(host);
    expect(el.value).toBe("");
    expect(changes).toHaveLength(0);
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(false);
    expect(cell(calendar, "2026-12-10").getAttribute("data-range-start")).toBe("");
    expect(cell(calendar, "2026-12-10").getAttribute("aria-selected")).toBe("true");

    day(calendar, "2026-12-15").click();
    await settle(host);

    expect(el.value).toBe("2026-12-10/2026-12-15");
    expect(changes.at(-1)).toEqual({
      value: "2026-12-10/2026-12-15",
      start: "2026-12-10",
      end: "2026-12-15",
    });
    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
    expect(cell(calendar, "2026-12-10").getAttribute("data-range-start")).toBe("");
    expect(cell(calendar, "2026-12-12").getAttribute("data-in-range")).toBe("");
    expect(cell(calendar, "2026-12-15").getAttribute("data-range-end")).toBe("");
  });

  it("sorts a reversed selection and accepts the same day twice", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08"></anga-date-range-picker>`,
    );
    const { el, shadow } = await open(host);
    const calendar = calendars(shadow)[0];

    day(calendar, "2026-12-20").click();
    day(calendar, "2026-12-10").click();
    await settle(host);
    expect(el.value).toBe("2026-12-10/2026-12-20");

    shadow.querySelector<HTMLButtonElement>('[part="button"]')!.click();
    await settle(host);
    day(calendar, "2026-12-12").click();
    day(calendar, "2026-12-12").click();
    await settle(host);
    expect(el.value).toBe("2026-12-12/2026-12-12");
  });

  it("previews the range on hover after the start is set", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08"></anga-date-range-picker>`,
    );
    const { shadow } = await open(host);
    const calendar = calendars(shadow)[0];

    day(calendar, "2026-12-10").click();
    await settle(host);

    const target = day(calendar, "2026-12-15");
    target.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, composed: true }));
    await settle(host);

    expect(cell(calendar, "2026-12-12").getAttribute("data-in-range")).toBe("");
    expect(cell(calendar, "2026-12-12").getAttribute("data-range-preview")).toBeNull();
    expect(cell(calendar, "2026-12-10").getAttribute("data-range-start")).toBe("");
    expect(cell(calendar, "2026-12-10").getAttribute("data-range-preview")).toBeNull();
    expect(cell(calendar, "2026-12-15").getAttribute("data-range-end")).toBe("");
    expect(cell(calendar, "2026-12-15").getAttribute("data-range-preview")).toBe("");
  });

  it("keeps the two panels one month apart when either navigates", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08" months="2" value="2026-12-10/2026-12-14"></anga-date-range-picker>`,
    );
    const { shadow } = await open(host);
    const [primary, secondary] = calendars(shadow);

    shadowOf(primary).querySelector<HTMLButtonElement>('[part="next"]')!.click();
    await settle(host);
    expect(primary.month).toBe("2027-01");
    expect(secondary.month).toBe("2027-02");

    shadowOf(secondary).querySelector<HTMLButtonElement>('[part="next"]')!.click();
    await settle(host);
    expect(primary.month).toBe("2027-02");
    expect(secondary.month).toBe("2027-03");
  });

  it("selects a month range with month precision", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Period" precision="month" today="2026-12-08"></anga-date-range-picker>`,
    );
    const { el, shadow } = await open(host);
    const calendar = calendars(shadow)[0];

    expect(calendar.view).toBe("month");
    month(calendar, "2026-03").click();
    month(calendar, "2026-08").click();
    await settle(host);

    expect(el.value).toBe("2026-03/2026-08");
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("2026");
  });

  it("selects a year range with year precision", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Era" precision="year" today="2026-12-08"></anga-date-range-picker>`,
    );
    const { el, shadow } = await open(host);
    const calendar = calendars(shadow)[0];

    expect(calendar.view).toBe("year");
    year(calendar, "2021").click();
    year(calendar, "2025").click();
    await settle(host);

    expect(el.value).toBe("2021/2025");
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("2021");
  });

  it("uses one panel for month and year precision even with months=2", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Period" precision="month" months="2"></anga-date-range-picker>`,
    );
    const { shadow } = await open(host);
    expect(calendars(shadow)).toHaveLength(1);
  });

  it("shows an external range and starts at its first month", async () => {
    const host = await mount(
      `<anga-date-range-picker
        label="Stay"
        locale="en-US"
        value="2026-03-10/2026-03-14"
      ></anga-date-range-picker>`,
    );
    const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;
    const shadow = shadowOf(el);
    const calendar = calendars(shadow)[0];

    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("Mar");
    expect(calendar.month).toBe("2026-03");
    expect(cell(calendar, "2026-03-10").getAttribute("data-range-start")).toBe("");
    expect(cell(calendar, "2026-03-12").getAttribute("data-in-range")).toBe("");
    expect(cell(calendar, "2026-03-14").getAttribute("data-range-end")).toBe("");
  });

  it("clears the range and emits change", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" value="2026-12-10/2026-12-14"></anga-date-range-picker>`,
    );
    const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string; start: string; end: string }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string; start: string; end: string }>).detail);
    });

    const clear = shadow.querySelector<HTMLButtonElement>('[part="clear"]')!;
    expect(clear.hasAttribute("hidden")).toBe(false);
    clear.click();
    await settle(host);

    expect(el.value).toBe("");
    expect(changes.at(-1)).toEqual({ value: "", start: "", end: "" });
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("Pick a date range");
  });

  it("closes on Escape and discards an incomplete range", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" today="2026-12-08" value="2026-12-01/2026-12-05"></anga-date-range-picker>`,
    );
    const { el, shadow } = await open(host);
    const calendar = calendars(shadow)[0];

    day(calendar, "2026-12-20").click();
    await settle(host);
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }),
    );
    await settle(host);

    expect(shadow.querySelector('[part="panel"]')?.hasAttribute("hidden")).toBe(true);
    expect(el.value).toBe("2026-12-01/2026-12-05");
  });

  it("is invalid when required and empty", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" required></anga-date-range-picker>`,
    );
    const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;

    await settle(host);
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);

    el.value = "2026-12-10/2026-12-14";
    await settle(host);
    expect(el.validity?.valueMissing).toBe(false);
    expect(el.checkValidity()).toBe(true);
  });

  it("disables the trigger and the calendars", async () => {
    const host = await mount(
      `<anga-date-range-picker label="Stay" disabled></anga-date-range-picker>`,
    );
    const el = host.querySelector("anga-date-range-picker") as AngaDateRangePicker;
    const shadow = shadowOf(el);

    expect(shadow.querySelector<HTMLButtonElement>('[part="button"]')?.disabled).toBe(true);
    const calendar = calendars(shadow)[0];
    expect(calendar.disabled).toBe(true);
  });
});
