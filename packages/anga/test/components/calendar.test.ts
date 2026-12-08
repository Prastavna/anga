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
});
