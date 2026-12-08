import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/calendar/element.ts";
import type { AngaCalendar } from "../../src/web/calendar/element.ts";
import { calendarManifest } from "../../src/web/calendar/manifest.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const dayFor = (shadow: ShadowRoot, iso: string): HTMLButtonElement => {
  const button = shadow.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`);
  if (!button) throw new Error(`day ${iso} not found`);
  return button;
};

const headerTexts = (shadow: ShadowRoot): string[] =>
  Array.from(shadow.querySelectorAll('[part~="weekday"]')).map(
    (cell) => cell.textContent?.trim() ?? "",
  );

const monthTitle = (shadow: ShadowRoot): string =>
  shadow.querySelector('[part="title"]')?.textContent?.trim() ?? "";

const isoDayNumber = (locale: string, iso: string): string => {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return (
    new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: "UTC" })
      .formatToParts(date)
      .find((part) => part.type === "day")?.value ?? String(day)
  );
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

  it("follows the locale week start", async () => {
    const us = await mount(`<anga-calendar locale="en-US" value="2026-12-15"></anga-calendar>`);
    const usEl = us.querySelector("anga-calendar") as AngaCalendar;
    const usShadow = shadowOf(usEl);
    const sunday = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2024, 0, 7)));
    expect(headerTexts(usShadow)[0]).toBe(sunday);
    expect(headerTexts(usShadow)).toHaveLength(7);

    const gb = await mount(`<anga-calendar locale="en-GB" value="2026-12-15"></anga-calendar>`);
    const gbEl = gb.querySelector("anga-calendar") as AngaCalendar;
    const gbShadow = shadowOf(gbEl);
    const monday = new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2024, 0, 8)));
    expect(headerTexts(gbShadow)[0]).toBe(monday);

    // An explicit first day wins over the locale.
    gbEl.firstDayOfWeek = 0;
    await settle(gb);
    expect(headerTexts(shadowOf(gbEl))[0]).toBe(
      new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(
        new Date(Date.UTC(2024, 0, 7)),
      ),
    );
  });

  it("localizes the digits, direction and month name and stays Gregorian", async () => {
    const host = await mount(`<anga-calendar locale="ar-SA" value="2024-03-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    // ar-SA defaults to the Islamic calendar; the grid must still be Gregorian.
    expect(el.getAttribute("dir")).toBe("rtl");
    expect(monthTitle(shadow)).toBe(
      new Intl.DateTimeFormat("ar-SA-u-ca-gregory", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2024, 2, 1))),
    );
    expect(monthTitle(shadow)).toContain("مارس");

    const selected = dayFor(shadow, "2024-03-15");
    expect(selected.textContent?.trim()).toBe(isoDayNumber("ar-SA-u-ca-gregory", "2024-03-15"));
    expect(selected.getAttribute("aria-label")).toContain("٢٠٢٤");
  });

  it("selects a day, updates value and emits change with a civil date", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string; date: Date }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string; date: Date }>).detail);
    });

    dayFor(shadow, "2026-12-20").click();
    await settle(host);

    expect(el.value).toBe("2026-12-20");
    expect(changes.at(-1)?.value).toBe("2026-12-20");
    expect(changes.at(-1)?.date).toBeInstanceOf(Date);
    expect(changes.at(-1)?.date.toISOString()).toBe("2026-12-20T00:00:00.000Z");
    expect(shadow.querySelector('td[aria-selected="true"] button')?.textContent?.trim()).toBe("20");
  });

  it("moves focus with arrows, Home, End and the page keys", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-15" first-day-of-week="1"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const months: Array<{ month: string }> = [];
    el.addEventListener("month-change", (event) => {
      months.push((event as CustomEvent<{ month: string }>).detail);
    });
    const grid = shadow.querySelector('[part="grid"]')!;

    keydown(grid, "ArrowRight");
    await settle(host);
    expect(dayFor(shadow, "2026-12-16").tabIndex).toBe(0);
    expect(dayFor(shadow, "2026-12-15").tabIndex).toBe(-1);

    keydown(grid, "ArrowDown");
    await settle(host);
    expect(dayFor(shadow, "2026-12-23").tabIndex).toBe(0);

    keydown(grid, "Home");
    await settle(host);
    expect(dayFor(shadow, "2026-12-21").tabIndex).toBe(0);

    keydown(grid, "End");
    await settle(host);
    expect(dayFor(shadow, "2026-12-27").tabIndex).toBe(0);

    keydown(grid, "PageDown");
    await settle(host);
    expect(monthTitle(shadow)).toContain("January");
    expect(monthTitle(shadow)).toContain("2027");
    expect(months.at(-1)).toEqual({ month: "2027-01" });

    keydown(grid, "PageDown", { shiftKey: true });
    await settle(host);
    expect(monthTitle(shadow)).toContain("2028");
    expect(months.at(-1)).toEqual({ month: "2028-01" });

    keydown(grid, "PageUp", { shiftKey: true });
    await settle(host);
    expect(monthTitle(shadow)).toContain("2027");
  });

  it("reverses the horizontal arrows in a right-to-left locale", async () => {
    const host = await mount(
      `<anga-calendar locale="ar-EG" value="2026-12-15" first-day-of-week="6"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const grid = shadow.querySelector('[part="grid"]')!;

    expect(el.getAttribute("dir")).toBe("rtl");
    keydown(grid, "ArrowRight");
    await settle(host);
    expect(dayFor(shadow, "2026-12-14").tabIndex).toBe(0);

    keydown(grid, "ArrowLeft");
    await settle(host);
    expect(dayFor(shadow, "2026-12-15").tabIndex).toBe(0);
  });

  it("keeps Home on a visible previous-month day", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-01" first-day-of-week="1"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const months: Array<{ month: string }> = [];
    el.addEventListener("month-change", (event) => {
      months.push((event as CustomEvent<{ month: string }>).detail);
    });

    keydown(shadow.querySelector('[part="grid"]')!, "Home");
    await settle(host);

    expect(dayFor(shadow, "2026-11-30").tabIndex).toBe(0);
    expect(monthTitle(shadow)).toContain("December");
    // The visible month did not change, so no month-change event.
    expect(months).toHaveLength(0);
  });

  it("disables days outside min and max, disabled dates and the whole calendar", async () => {
    const host = await mount(
      `<anga-calendar
        value="2026-12-15"
        min="2026-12-10"
        max="2026-12-20"
        first-day-of-week="1"
      ></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(dayFor(shadow, "2026-12-05").disabled).toBe(true);
    expect(dayFor(shadow, "2026-12-10").disabled).toBe(false);
    expect(dayFor(shadow, "2026-12-20").disabled).toBe(false);
    expect(dayFor(shadow, "2026-12-21").disabled).toBe(true);

    // Neighbouring months are out of range, so their buttons are disabled too.
    expect(shadow.querySelector<HTMLButtonElement>('[part~="outside"] button')?.disabled).toBe(
      true,
    );
    expect(shadow.querySelector<HTMLButtonElement>('[part="prev"]')?.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part="next"]')?.disabled).toBe(true);

    el.disabledDates = ["2026-12-12"];
    await settle(host);
    expect(dayFor(shadow, "2026-12-12").disabled).toBe(true);

    el.disabled = true;
    await settle(host);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-disabled")).toBe("true");
    expect(dayFor(shadow, "2026-12-15").disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part="prev"]')?.disabled).toBe(true);
  });

  it("drops outside buttons and changes the month when outside days are hidden", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-01" first-day-of-week="1"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    el.showOutsideDays = false;
    await settle(host);
    expect(shadow.querySelectorAll('[part~="outside"] button')).toHaveLength(0);
    expect(dayFor(shadow, "2026-12-01").tabIndex).toBe(0);

    keydown(shadow.querySelector('[part="grid"]')!, "ArrowLeft");
    await settle(host);
    expect(monthTitle(shadow)).toContain("November");
    expect(dayFor(shadow, "2026-11-30").tabIndex).toBe(0);
  });

  it("supports fixed weeks and a changing month length", async () => {
    const host = await mount(`<anga-calendar locale="en-GB" value="2026-12-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    // December 2026 starts on Tuesday: five rows with a Monday start.
    expect(shadow.querySelectorAll('[part~="week"]')).toHaveLength(5);
    expect(shadow.querySelectorAll('[role="gridcell"]')).toHaveLength(35);

    el.fixedWeeks = true;
    await settle(host);
    expect(shadow.querySelectorAll('[part~="week"]')).toHaveLength(6);
    expect(shadow.querySelectorAll('[role="gridcell"]')).toHaveLength(42);

    const shortMonth = await mount(
      `<anga-calendar locale="en-GB" value="2027-02-15" fixed-weeks></anga-calendar>`,
    );
    const shortEl = shortMonth.querySelector("anga-calendar") as AngaCalendar;
    expect(shadowOf(shortEl).querySelectorAll('[part~="week"]')).toHaveLength(6);
  });

  it("marks the pinned today and tolerates a bad time zone", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-15" time-zone="Not/AZone" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    // An invalid zone falls back to the runtime zone without throwing.
    expect(shadow.querySelector('[part="grid"]')).toBeTruthy();

    el.today = "2026-12-20";
    await settle(host);
    const cells = shadow.querySelectorAll('[aria-current="date"]');
    expect(cells).toHaveLength(1);
    expect(cells[0]?.getAttribute("part")).toContain("today");
    expect(dayFor(shadow, "2026-12-20")).toBeTruthy();
  });

  it("ignores invalid value and month input", async () => {
    const host = await mount(`<anga-calendar value="not-a-date" locale="en-US"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(el.value).toBe("not-a-date");
    expect(shadow.querySelector('[part="grid"]')).toBeTruthy();
    expect(monthTitle(shadow).length).toBeGreaterThan(0);
    expect(shadow.querySelector('td[aria-selected="true"]')).toBeNull();

    el.month = "2026-13";
    await settle(host);
    expect(shadow.querySelector('[part="grid"]')).toBeTruthy();
  });

  it("follows a month property and keeps navigation internal", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15" locale="en-US"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    el.month = "2026-03";
    await settle(host);
    expect(monthTitle(shadow)).toBe(
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2026, 2, 1))),
    );

    el.month = "2026-05";
    await settle(host);
    expect(monthTitle(shadow)).toContain("May");
  });

  it("follows the value month when no month is pinned", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15" locale="en-US"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    el.value = "2027-03-10";
    await settle(host);
    expect(monthTitle(shadow)).toContain("March");
    expect(monthTitle(shadow)).toContain("2027");
    expect(dayFor(shadow, "2027-03-10").closest("td")?.getAttribute("aria-selected")).toBe("true");
  });

  it("decides today in the requested time zone", async () => {
    const zones = ["Pacific/Kiritimati", "Pacific/Midway"];
    const expected = zones.map((timeZone) => {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(new Date());
      const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? "";
      return { timeZone, iso: `${get("year")}-${get("month")}-${get("day")}` };
    });

    expect(expected[0]!.iso).not.toBe(expected[1]!.iso);

    for (const zone of expected) {
      const host = await mount(
        `<anga-calendar locale="en-US" time-zone="${zone.timeZone}"></anga-calendar>`,
      );
      const el = host.querySelector("anga-calendar") as AngaCalendar;
      el.month = zone.iso.slice(0, 7);
      await settle(host);
      const cell = dayFor(shadowOf(el), zone.iso).closest("td");
      expect(cell?.getAttribute("aria-current"), zone.timeZone).toBe("date");
    }
  });

  it("skips disabled dates when moving with the keyboard", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-11" locale="en-US" first-day-of-week="1"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    el.disabledDates = ["2026-12-12"];
    await settle(host);

    keydown(shadow.querySelector('[part="grid"]')!, "ArrowRight");
    await settle(host);
    expect(dayFor(shadow, "2026-12-13").tabIndex).toBe(0);
  });

  it("moves to the selected month when an outside day is chosen", async () => {
    const host = await mount(
      `<anga-calendar value="2026-12-15" first-day-of-week="1" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const months: Array<{ month: string }> = [];
    el.addEventListener("month-change", (event) => {
      months.push((event as CustomEvent<{ month: string }>).detail);
    });

    dayFor(shadow, "2026-11-30").click();
    await settle(host);

    expect(el.value).toBe("2026-11-30");
    expect(monthTitle(shadow)).toContain("November");
    expect(months.at(-1)).toEqual({ month: "2026-11" });
  });

  it("drills from day to month to year and back", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15" locale="en-US"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const views: string[] = [];
    el.addEventListener("view-change", (event) => {
      views.push((event as CustomEvent<{ view: string }>).detail.view);
    });

    expect(el.view).toBe("day");
    let title = shadow.querySelector<HTMLButtonElement>('button[part="title"]')!;
    title.click();
    await settle(host);

    expect(el.view).toBe("month");
    expect(el.getAttribute("view")).toBe("month");
    expect(shadow.querySelectorAll('td[part="month"]')).toHaveLength(12);
    expect(monthTitle(shadow)).toBe("2026");

    title = shadow.querySelector<HTMLButtonElement>('button[part="title"]')!;
    title.click();
    await settle(host);

    expect(el.view).toBe("year");
    expect(shadow.querySelectorAll('td[part="year"]')).toHaveLength(10);
    expect(monthTitle(shadow)).toContain("2020");
    expect(monthTitle(shadow)).toContain("2029");
    expect(shadow.querySelector('button[part="title"]')).toBeNull();

    shadow.querySelector<HTMLButtonElement>('button[data-year="2024"]')!.click();
    await settle(host);
    expect(el.view).toBe("month");
    expect(monthTitle(shadow)).toBe("2024");

    shadow.querySelector<HTMLButtonElement>('button[data-month="3"]')!.click();
    await settle(host);
    expect(el.view).toBe("day");
    expect(monthTitle(shadow)).toContain("March");
    expect(monthTitle(shadow)).toContain("2024");
    expect(views).toEqual(["month", "year", "month", "day"]);
  });

  it("selects a month with month precision", async () => {
    const host = await mount(
      `<anga-calendar precision="month" value="2026-03" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string; date: Date }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string; date: Date }>).detail);
    });

    expect(el.view).toBe("month");
    expect(el.value).toBe("2026-03");
    expect(monthTitle(shadow)).toBe("2026");

    shadow.querySelector<HTMLButtonElement>('button[data-month="8"]')!.click();
    await settle(host);

    expect(el.value).toBe("2026-08");
    expect(changes.at(-1)?.value).toBe("2026-08");
    expect(changes.at(-1)?.date.toISOString()).toBe("2026-08-01T00:00:00.000Z");
    expect(el.view).toBe("month");
    expect(
      shadow.querySelector('button[data-month="8"]')?.closest("td")?.getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("selects a year with year precision", async () => {
    const host = await mount(
      `<anga-calendar precision="year" value="2024" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string; date: Date }> = [];
    el.addEventListener("change", (event) => {
      changes.push((event as CustomEvent<{ value: string; date: Date }>).detail);
    });

    expect(el.view).toBe("year");
    expect(monthTitle(shadow)).toContain("2020");
    expect(shadow.querySelectorAll('td[part="year"]')).toHaveLength(10);

    shadow.querySelector<HTMLButtonElement>('button[data-year="2027"]')!.click();
    await settle(host);

    expect(el.value).toBe("2027");
    expect(changes.at(-1)?.value).toBe("2027");
    expect(changes.at(-1)?.date.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("moves and selects in the month view with the keyboard", async () => {
    const host = await mount(
      `<anga-calendar precision="month" value="2026-03" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const grid = shadow.querySelector('[part="grid"]')!;
    const monthTab = (month: number): number | undefined =>
      shadow.querySelector<HTMLButtonElement>(`button[data-month="${month}"]`)?.tabIndex;

    expect(monthTab(3)).toBe(0);
    keydown(grid, "ArrowRight");
    await settle(host);
    expect(monthTab(4)).toBe(0);

    keydown(grid, "ArrowDown");
    await settle(host);
    expect(monthTab(7)).toBe(0);

    keydown(grid, "Home");
    await settle(host);
    expect(monthTab(1)).toBe(0);

    keydown(grid, "End");
    await settle(host);
    expect(monthTab(12)).toBe(0);

    keydown(grid, "PageDown");
    await settle(host);
    expect(monthTitle(shadow)).toBe("2027");
    expect(monthTab(12)).toBe(0);

    keydown(grid, "Enter");
    await settle(host);
    expect(el.value).toBe("2027-12");
  });

  it("moves and selects in the year view with the keyboard", async () => {
    const host = await mount(
      `<anga-calendar precision="year" value="2024" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const grid = shadow.querySelector('[part="grid"]')!;
    const yearTab = (year: number): number | undefined =>
      shadow.querySelector<HTMLButtonElement>(`button[data-year="${year}"]`)?.tabIndex;

    expect(yearTab(2024)).toBe(0);
    keydown(grid, "ArrowRight");
    await settle(host);
    expect(yearTab(2025)).toBe(0);

    keydown(grid, "ArrowDown");
    await settle(host);
    expect(yearTab(2029)).toBe(0);

    keydown(grid, "Home");
    await settle(host);
    expect(yearTab(2020)).toBe(0);

    keydown(grid, "End");
    await settle(host);
    expect(yearTab(2029)).toBe(0);

    keydown(grid, "PageDown");
    await settle(host);
    expect(monthTitle(shadow)).toContain("2030");
    expect(monthTitle(shadow)).toContain("2039");
    expect(yearTab(2039)).toBe(0);

    keydown(grid, "Enter");
    await settle(host);
    expect(el.value).toBe("2039");
  });

  it("changes the year or decade with the navigation buttons", async () => {
    const monthHost = await mount(
      `<anga-calendar precision="month" value="2026-03" locale="en-US"></anga-calendar>`,
    );
    const monthEl = monthHost.querySelector("anga-calendar") as AngaCalendar;
    const monthShadow = shadowOf(monthEl);

    monthShadow.querySelector<HTMLButtonElement>('[part="next"]')!.click();
    await settle(monthHost);
    expect(monthTitle(monthShadow)).toBe("2027");

    monthShadow.querySelector<HTMLButtonElement>('[part="prev"]')!.click();
    await settle(monthHost);
    expect(monthTitle(monthShadow)).toBe("2026");

    const yearHost = await mount(
      `<anga-calendar precision="year" value="2024" locale="en-US"></anga-calendar>`,
    );
    const yearEl = yearHost.querySelector("anga-calendar") as AngaCalendar;
    const yearShadow = shadowOf(yearEl);

    yearShadow.querySelector<HTMLButtonElement>('[part="next"]')!.click();
    await settle(yearHost);
    expect(monthTitle(yearShadow)).toContain("2030");
    expect(monthTitle(yearShadow)).toContain("2039");
  });

  it("toggles a 24-hour time row and reports time changes", async () => {
    const host = await mount(
      `<anga-calendar
        locale="en-GB"
        with-time
        time="09:05"
        value="2026-12-15"
      ></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const changes: Array<{ value: string; date: Date; time?: string }> = [];
    const times: Array<{ time: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as CustomEvent<{ value: string; date: Date; time?: string }>).detail),
    );
    el.addEventListener("time-change", (event) =>
      times.push((event as CustomEvent<{ time: string }>).detail),
    );

    expect(shadow.querySelector('[part="time"]')?.hasAttribute("hidden")).toBe(false);
    const hour = shadow.querySelector<HTMLSelectElement>('[part="hour"]')!;
    const minute = shadow.querySelector<HTMLSelectElement>('[part="minute"]')!;
    const period = shadow.querySelector<HTMLSelectElement>('[part="period"]')!;
    expect(hour.value).toBe("9");
    expect(minute.value).toBe("5");
    expect(period.closest("label")?.hasAttribute("hidden")).toBe(true);

    hour.value = "14";
    hour.dispatchEvent(new Event("change"));
    await settle(host);
    expect(el.time).toBe("14:05");
    expect(times.at(-1)).toEqual({ time: "14:05" });

    minute.value = "30";
    minute.dispatchEvent(new Event("change"));
    await settle(host);
    expect(el.time).toBe("14:30");
    expect(times.at(-1)).toEqual({ time: "14:30" });

    dayFor(shadow, "2026-12-20").click();
    await settle(host);
    expect(changes.at(-1)?.value).toBe("2026-12-20");
    expect(changes.at(-1)?.time).toBe("14:30");
  });

  it("uses a 12-hour clock with a localized day period", async () => {
    const host = await mount(
      `<anga-calendar locale="en-US" with-time time="13:05" view="day"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const hour = shadow.querySelector<HTMLSelectElement>('[part="hour"]')!;
    const period = shadow.querySelector<HTMLSelectElement>('[part="period"]')!;

    expect(period.closest("label")?.hasAttribute("hidden")).toBe(false);
    expect(hour.value).toBe("1");
    expect(period.value).toBe("pm");

    period.value = "am";
    period.dispatchEvent(new Event("change"));
    await settle(host);
    expect(el.time).toBe("01:05");

    hour.value = "12";
    hour.dispatchEvent(new Event("change"));
    await settle(host);
    expect(el.time).toBe("00:05");
    expect(period.options[0]?.textContent).toBe("AM");
    expect(period.options[1]?.textContent).toBe("PM");
  });

  it("supports seconds and stepped options", async () => {
    const host = await mount(
      `<anga-calendar
        locale="en-GB"
        with-time
        show-seconds
        minute-step="15"
        second-step="10"
        time="10:07:30"
      ></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const minute = shadow.querySelector<HTMLSelectElement>('[part="minute"]')!;
    const second = shadow.querySelector<HTMLSelectElement>('[part="second"]')!;
    const minutes = Array.from(minute.options).map((option) => Number(option.value));
    const seconds = Array.from(second.options).map((option) => Number(option.value));

    expect(minutes).toEqual([0, 7, 15, 30, 45]);
    expect(seconds).toEqual([0, 10, 20, 30, 40, 50]);
    expect(second.closest("label")?.hasAttribute("hidden")).toBe(false);

    second.value = "40";
    second.dispatchEvent(new Event("change"));
    await settle(host);
    expect(el.time).toBe("10:07:40");
  });

  it("disables the time controls with the calendar", async () => {
    const host = await mount(`<anga-calendar with-time time="09:05" disabled></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(shadow.querySelector<HTMLSelectElement>('[part="hour"]')?.disabled).toBe(true);
    expect(shadow.querySelector<HTMLSelectElement>('[part="minute"]')?.disabled).toBe(true);
    expect(shadow.querySelector<HTMLSelectElement>('[part="second"]')?.disabled).toBe(true);
    expect(shadow.querySelector<HTMLSelectElement>('[part="period"]')?.disabled).toBe(true);
  });

  it("disables whole months and years outside min and max", async () => {
    const host = await mount(
      `<anga-calendar
        precision="month"
        value="2026-06"
        min="2026-05-01"
        max="2026-08-31"
        locale="en-US"
      ></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const monthDisabled = (month: number): boolean =>
      shadow.querySelector<HTMLButtonElement>(`button[data-month="${month}"]`)!.disabled;

    expect(monthDisabled(4)).toBe(true);
    expect(monthDisabled(5)).toBe(false);
    expect(monthDisabled(8)).toBe(false);
    expect(monthDisabled(9)).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part="prev"]')?.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part="next"]')?.disabled).toBe(true);
  });

  it("clamps the view to the precision", async () => {
    const host = await mount(
      `<anga-calendar precision="year" view="day" value="2024" locale="en-US"></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    expect(el.view).toBe("year");
    expect(el.getAttribute("view")).toBe("year");
    expect(shadowOf(el).querySelectorAll('td[part="year"]')).toHaveLength(10);
  });

  it("follows an external view change", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15" locale="en-US"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;

    el.view = "year";
    await settle(host);
    expect(shadowOf(el).querySelectorAll('td[part="year"]')).toHaveLength(10);
    expect(monthTitle(shadowOf(el))).toContain("2020");

    el.view = "day";
    await settle(host);
    expect(monthTitle(shadowOf(el))).toContain("December");
  });

  it("accepts month and year bounds and a longer value", async () => {
    const host = await mount(
      `<anga-calendar
        precision="month"
        value="2026-08-20"
        min="2026-05"
        max="2026-08"
        locale="en-US"
      ></anga-calendar>`,
    );
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);
    const monthDisabled = (month: number): boolean =>
      shadow.querySelector<HTMLButtonElement>(`button[data-month="${month}"]`)!.disabled;

    expect(el.view).toBe("month");
    expect(
      shadow.querySelector('button[data-month="8"]')?.closest("td")?.getAttribute("aria-selected"),
    ).toBe("true");
    expect(monthDisabled(4)).toBe(true);
    expect(monthDisabled(5)).toBe(false);
    expect(monthDisabled(8)).toBe(false);
    expect(monthDisabled(9)).toBe(true);
  });

  it("keeps the time row hidden by default", async () => {
    const host = await mount(`<anga-calendar value="2026-12-15"></anga-calendar>`);
    const el = host.querySelector("anga-calendar") as AngaCalendar;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="time"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="hour"]')).toBeTruthy();
  });
});
