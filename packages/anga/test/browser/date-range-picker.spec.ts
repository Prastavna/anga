import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Real-browser checks for the range picker: dual panels, ranges across panels,
 * month and year precision, localized digits, keyboard selection and axe.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-date-range-picker") !== undefined);
});

async function mountRange(
  page: import("@playwright/test").Page,
  attributes: Record<string, string>,
): Promise<void> {
  await page.evaluate((attrs) => {
    document.querySelector("anga-date-range-picker[data-test]")?.remove();
    const el = document.createElement("anga-date-range-picker");
    el.dataset.test = "";
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    document.body.append(el);
  }, attributes);
  await page.waitForFunction(() =>
    Boolean(
      document
        .querySelector("anga-date-range-picker[data-test]")
        ?.shadowRoot?.querySelector('[part="button"]'),
    ),
  );
}

const valueOf = (page: import("@playwright/test").Page): Promise<string> =>
  page.evaluate(
    () =>
      (
        document.querySelector("anga-date-range-picker[data-test]") as HTMLElement & {
          value: string;
        }
      ).value,
  );

test("selects a range across two month panels", async ({ page }) => {
  await mountRange(page, {
    locale: "en-GB",
    today: "2026-12-08",
    months: "2",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();
  await expect(host.locator('[part="panel"]')).toBeVisible();

  const calendars = host.locator("anga-calendar");
  await expect(calendars).toHaveCount(2);
  await expect(calendars.nth(0)).toContainText("December");
  await expect(calendars.nth(1)).toContainText("January");

  await calendars.nth(0).locator('button[data-date="2026-12-20"]').click();
  await calendars.nth(1).locator('button[data-date="2027-01-05"]').click();

  await expect(host.locator('[part="panel"]')).toBeHidden();
  expect(await valueOf(page)).toBe("2026-12-20/2027-01-05");
  await expect(host.locator('[part="value"]')).toContainText("20 Dec 2026");
  await expect(host.locator('[part="value"]')).toContainText("5 Jan 2027");
});

test("selects a month range", async ({ page }) => {
  await mountRange(page, {
    locale: "en-US",
    precision: "month",
    today: "2026-12-08",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();
  const calendar = host.locator("anga-calendar");
  await expect(calendar).toHaveAttribute("view", "month");

  await calendar.locator('button[data-month-value="2026-03"]').click();
  await calendar.locator('button[data-month-value="2026-08"]').click();

  expect(await valueOf(page)).toBe("2026-03/2026-08");
  await expect(host.locator('[part="value"]')).toContainText("2026");
});

test("selects a year range", async ({ page }) => {
  await mountRange(page, {
    locale: "en-US",
    precision: "year",
    today: "2026-12-08",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();
  const calendar = host.locator("anga-calendar");
  await expect(calendar).toHaveAttribute("view", "year");

  await calendar.locator('button[data-year-value="2021"]').click();
  await calendar.locator('button[data-year-value="2025"]').click();

  expect(await valueOf(page)).toBe("2021/2025");
});

test("drills the primary panel alone in dual mode", async ({ page }) => {
  await mountRange(page, {
    locale: "en-US",
    today: "2026-12-08",
    months: "2",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();
  const calendars = host.locator("anga-calendar");
  await expect(calendars).toHaveCount(2);

  await calendars.nth(0).locator('[part="title"]').click();
  await expect(calendars.nth(0)).toHaveAttribute("view", "month");
  await expect(calendars.nth(1)).toBeHidden();

  await calendars.nth(0).locator('button[data-month-value="2026-03"]').click();
  await expect(calendars.nth(0)).toHaveAttribute("view", "day");
  await expect(calendars.nth(1)).toBeVisible();
});

test("selects a range with the keyboard", async ({ page }) => {
  await mountRange(page, {
    locale: "en-US",
    today: "2026-12-08",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");

  await expect(host.locator('[part="panel"]')).toBeHidden();
  expect(await valueOf(page)).toBe("2026-12-09/2026-12-11");
  const focusedPart = await host.evaluate(
    (el) => (el.shadowRoot?.activeElement as HTMLElement | null)?.getAttribute("part") ?? "",
  );
  expect(focusedPart).toBe("button");
});

test("closes on Escape and returns focus to the trigger", async ({ page }) => {
  await mountRange(page, { locale: "en-US", today: "2026-12-08" });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();
  await expect(host.locator('[part="panel"]')).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(host.locator('[part="panel"]')).toBeHidden();
  const focusedPart = await host.evaluate(
    (el) => (el.shadowRoot?.activeElement as HTMLElement | null)?.getAttribute("part") ?? "",
  );
  expect(focusedPart).toBe("button");
});

test("uses locale digits and direction", async ({ page }) => {
  await mountRange(page, {
    locale: "ar-EG",
    today: "2026-12-08",
    value: "2026-12-10/2026-12-14",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await expect(host.locator('[part="value"]')).toContainText(/[\u0660-\u0669]/);
  const direction = await host
    .locator("anga-calendar")
    .first()
    .evaluate((el) => el.getAttribute("dir"));
  expect(direction).toBe("rtl");
});

test("the range picker has no serious axe violations", async ({ page }) => {
  await mountRange(page, {
    locale: "en-GB",
    today: "2026-12-08",
    months: "2",
    value: "2026-12-10/2026-12-14",
    label: "Stay dates",
  });

  const host = page.locator("anga-date-range-picker[data-test]");
  await host.locator("button.trigger").click();

  const results = await new AxeBuilder({ page })
    .include("anga-date-range-picker[data-test]")
    .analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
