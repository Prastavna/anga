import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Real-browser checks for the calendar: Intl week data, localized digits,
 * right-to-left navigation and the roving keyboard model.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-calendar") !== undefined);
});

async function mountCalendar(
  page: import("@playwright/test").Page,
  attributes: Record<string, string>,
): Promise<void> {
  await page.evaluate((attrs) => {
    document.querySelector("anga-calendar[data-test]")?.remove();
    const el = document.createElement("anga-calendar");
    el.dataset.test = "";
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    document.body.append(el);
  }, attributes);
  await page.waitForFunction(() =>
    Boolean(
      document.querySelector("anga-calendar[data-test]")?.shadowRoot?.querySelector("button"),
    ),
  );
}

const focusedDate = (page: import("@playwright/test").Page): Promise<string | undefined> =>
  page.evaluate(
    () =>
      document
        .querySelector("anga-calendar[data-test]")
        ?.shadowRoot?.activeElement?.getAttribute("data-date") ?? undefined,
  );

test("follows the locale week and real arrow keys", async ({ page }) => {
  await mountCalendar(page, {
    locale: "en-GB",
    value: "2026-12-15",
    today: "2026-12-08",
    "first-day-of-week": "-1",
  });

  const firstHeader = await page.evaluate(() => {
    const shadow = document.querySelector("anga-calendar[data-test]")!.shadowRoot!;
    return shadow.querySelector('[part~="weekday"]')?.textContent?.trim();
  });
  const monday = await page.evaluate(() =>
    new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2024, 0, 8)),
    ),
  );
  expect(firstHeader).toBe(monday);

  await page.locator("anga-calendar[data-test]").locator('button[data-date="2026-12-15"]').focus();
  await page.keyboard.press("ArrowRight");
  expect(await focusedDate(page)).toBe("2026-12-16");

  await page.keyboard.press("PageDown");
  const title = page.locator("anga-calendar[data-test]").locator('[part="title"]');
  await expect(title).toContainText("January");
  await expect(title).toContainText("2027");
  expect(await focusedDate(page)).toBe("2027-01-16");

  await page.keyboard.press("Enter");
  const value = await page.evaluate(
    () =>
      (document.querySelector("anga-calendar[data-test]") as HTMLElement & { value: string }).value,
  );
  expect(value).toBe("2027-01-16");
});

test("uses localized digits and reverses the arrows in a right-to-left locale", async ({
  page,
}) => {
  await mountCalendar(page, {
    locale: "ar-EG",
    value: "2026-12-15",
    today: "2026-12-08",
    "first-day-of-week": "-1",
  });

  const result = await page.evaluate(() => {
    const host = document.querySelector("anga-calendar[data-test]") as HTMLElement;
    const shadow = host.shadowRoot!;
    const button = shadow.querySelector<HTMLButtonElement>('button[data-date="2026-12-15"]')!;
    const expected = new Intl.DateTimeFormat("ar-EG-u-ca-gregory", {
      day: "numeric",
      timeZone: "UTC",
    })
      .formatToParts(new Date(Date.UTC(2026, 11, 15)))
      .find((part) => part.type === "day")?.value;
    return {
      dir: host.getAttribute("dir"),
      text: button.textContent?.trim(),
      expected,
      title: shadow.querySelector('[part="title"]')?.textContent?.trim(),
    };
  });

  expect(result.dir).toBe("rtl");
  expect(result.text).toBe(result.expected);
  expect(result.title).toContain("ديسمبر");

  await page.locator("anga-calendar[data-test]").locator('button[data-date="2026-12-15"]').focus();
  await page.keyboard.press("ArrowRight");
  expect(await focusedDate(page)).toBe("2026-12-14");
  await page.keyboard.press("ArrowLeft");
  expect(await focusedDate(page)).toBe("2026-12-15");
});

test("the calendar has no serious axe violations", async ({ page }) => {
  await mountCalendar(page, {
    locale: "en-GB",
    value: "2026-12-15",
    today: "2026-12-08",
    label: "Report date",
  });

  const results = await new AxeBuilder({ page }).include("anga-calendar[data-test]").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("drills through day, month and year in a real browser", async ({ page }) => {
  await mountCalendar(page, {
    locale: "en-US",
    value: "2026-12-15",
    today: "2026-12-08",
  });

  const host = page.locator("anga-calendar[data-test]");
  await host.locator('[part="title"]').click();
  await expect(host).toHaveAttribute("view", "month");
  await expect(host.locator('[part="title"]')).toHaveText("2026");
  await expect(host.locator('td[part="month"]')).toHaveCount(12);

  await host.locator('[part="title"]').click();
  await expect(host).toHaveAttribute("view", "year");
  await expect(host.locator('td[part="year"]')).toHaveCount(10);

  await host.locator('button[data-year="2021"]').click();
  await expect(host).toHaveAttribute("view", "month");
  await expect(host.locator('[part="title"]')).toHaveText("2021");

  await host.locator('button[data-month="4"]').click();
  await expect(host).toHaveAttribute("view", "day");
  await expect(host.locator('[part="title"]')).toContainText("April");
  await expect(host.locator('[part="title"]')).toContainText("2021");
});

test("selects a time and reports it with the change", async ({ page }) => {
  await mountCalendar(page, {
    locale: "en-GB",
    value: "2026-12-15",
    today: "2026-12-08",
    "with-time": "",
    time: "09:05",
  });

  await page.evaluate(() => {
    const el = document.querySelector("anga-calendar[data-test]") as HTMLElement;
    (window as unknown as { calendarChanges: unknown[] }).calendarChanges = [];
    el.addEventListener("change", (event) => {
      (window as unknown as { calendarChanges: unknown[] }).calendarChanges.push(
        (event as CustomEvent).detail,
      );
    });
  });

  const host = page.locator("anga-calendar[data-test]");
  await host.locator('[part="hour"]').selectOption("14");
  await host.locator('[part="minute"]').selectOption("30");

  const state = await page.evaluate(() => {
    const el = document.querySelector("anga-calendar[data-test]") as HTMLElement & {
      time: string;
    };
    const shadow = el.shadowRoot!;
    return {
      time: el.time,
      hour: (shadow.querySelector('[part="hour"]') as HTMLSelectElement).value,
      minute: (shadow.querySelector('[part="minute"]') as HTMLSelectElement).value,
    };
  });
  expect(state).toEqual({ time: "14:30", hour: "14", minute: "30" });

  await host.locator('button[data-date="2026-12-20"]').click();
  const changes = await page.evaluate(
    () => (window as unknown as { calendarChanges: Array<{ time?: string }> }).calendarChanges,
  );
  expect(changes.at(-1)?.time).toBe("14:30");
});
