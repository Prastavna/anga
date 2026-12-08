import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/calendar/element.ts";
import type { AngaCalendar } from "../../src/web/calendar/element.ts";
import { calendarManifest } from "../../src/web/calendar/manifest.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const dayButton = (shadow: ShadowRoot, day: string): HTMLButtonElement => {
  const buttons = Array.from(
    shadow.querySelectorAll<HTMLButtonElement>('td[part~="day"]:not([part~="outside"]) button'),
  );
  const button = buttons.find((candidate) => candidate.textContent?.trim() === day);
  if (!button) throw new Error(`day ${day} not found`);
  return button;
};

describe("anga-calendar", () => {
  it("renders every documented part from default props", async () => {
    const host = await mount(`<anga-calendar></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    for (const part of calendarManifest.parts) {
      expect(shadow.querySelector(`[part~="${part.name}"]`), `part="${part.name}"`).toBeTruthy();
    }
  });

  it("keeps the today part when the month does not contain today", async () => {
    const host = await mount(`<anga-calendar value="2020-02-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part~="today"]')).toBeTruthy();
  });

  it("renders one month grid with weekdays and six weeks", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="grid"]')?.getAttribute("role")).toBe("grid");
    expect(shadow.querySelectorAll('[part~="weekday"]')).toHaveLength(7);
    expect(shadow.querySelectorAll('[part~="week"]')).toHaveLength(6);
    expect(shadow.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
    expect(shadow.querySelectorAll('td button[part="button"]')).toHaveLength(42);

    const title = shadow.querySelector('[part="title"]')?.textContent?.trim();
    expect(title).toBe(
      new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
        new Date(2026, 11, 1),
      ),
    );
  });

  it("selects a day, updates value and emits change", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string; date: Date }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string; date: Date }>).detail);
    });

    dayButton(shadow, "20").click();
    await settle(host);

    expect(el.value).toBe("2026-12-20");
    expect(changes.at(-1)?.value).toBe("2026-12-20");
    expect(changes.at(-1)?.date).toBeInstanceOf(Date);
    expect(shadow.querySelector('td[aria-selected="true"] button')?.textContent?.trim()).toBe("20");
  });

  it("moves the roving focus with arrows and PageDown changes the month", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const months: Array<{ month: string }> = [];
    el.addEventListener("month-change", (event) => {
      months.push((event as CustomEvent<{ month: string }>).detail);
    });

    const grid = shadow.querySelector('[part="grid"]')!;
    keydown(grid, "ArrowRight");
    await settle(host);
    expect(dayButton(shadow, "16").tabIndex).toBe(0);
    expect(dayButton(shadow, "15").tabIndex).toBe(-1);

    keydown(grid, "ArrowDown");
    await settle(host);
    expect(dayButton(shadow, "23").tabIndex).toBe(0);

    keydown(grid, "Home");
    await settle(host);
    expect(dayButton(shadow, "21").tabIndex).toBe(0);

    keydown(grid, "PageDown");
    await settle(host);
    expect(shadow.querySelector('[part="title"]')?.textContent).toContain("January");
    expect(shadow.querySelector('[part="title"]')?.textContent).toContain("2027");
    expect(months.at(-1)).toEqual({ month: "2027-01" });
  });

  it("keeps Home focus on a visible previous-month day", async () => {
    const host = await mount(`<anga-calendar value="2026-12-01"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    keydown(shadow.querySelector('[part="grid"]')!, "Home");
    await settle(host);

    const outside = Array.from(
      shadow.querySelectorAll<HTMLButtonElement>('td[part~="outside"] button'),
    ).find((button) => button.textContent?.trim() === "30");
    expect(outside?.tabIndex).toBe(0);
    expect(shadow.querySelector('[part="title"]')?.textContent).toContain("December");
  });

  it("disables days outside min and max, and outside days when asked", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-15" min="2026-12-10" max="2026-12-20"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(dayButton(shadow, "5").disabled).toBe(true);
    expect(dayButton(shadow, "10").disabled).toBe(false);
    expect(dayButton(shadow, "20").disabled).toBe(false);
    expect(dayButton(shadow, "21").disabled).toBe(true);

    const outside = shadow.querySelector<HTMLButtonElement>(
      'td[part~="outside"]:not([part~="disabled"]) button',
    );
    expect(shadow.querySelectorAll('td[part~="outside"]').length).toBeGreaterThan(0);
    expect(outside).toBeTruthy();

    el.showOutsideDays = false;
    await settle(host);
    for (const cell of shadow.querySelectorAll<HTMLElement>('td[part~="outside"]')) {
      expect(cell.querySelector("button")?.disabled).toBe(true);
    }
  });
});
