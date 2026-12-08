import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Real-browser checks for the date picker precision: month and year values,
 * the matching calendar view and axe.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-date-picker") !== undefined);
});

async function mountPicker(
  page: import("@playwright/test").Page,
  attributes: Record<string, string>,
): Promise<void> {
  await page.evaluate((attrs) => {
    document.querySelector("anga-date-picker[data-test]")?.remove();
    const el = document.createElement("anga-date-picker");
    el.dataset.test = "";
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    document.body.append(el);
  }, attributes);
  await page.waitForFunction(() =>
    Boolean(
      document
        .querySelector("anga-date-picker[data-test]")
        ?.shadowRoot?.querySelector("button.trigger"),
    ),
  );
}

const valueOf = (page: import("@playwright/test").Page): Promise<string> =>
  page.evaluate(
    () =>
      (document.querySelector("anga-date-picker[data-test]") as HTMLElement & { value: string })
        .value,
  );

test("selects a month with month precision", async ({ page }) => {
  await mountPicker(page, {
    label: "Billing month",
    precision: "month",
    value: "2026-12-15",
    locale: "en-US",
  });

  const host = page.locator("anga-date-picker[data-test]");
  await expect(host.locator('[part="value"]')).toHaveText("Dec 2026");
  await host.locator("button.trigger").click();

  const calendar = host.locator("anga-calendar");
  await expect(calendar).toHaveAttribute("view", "month");
  await calendar.locator('button[data-month-value="2026-03"]').click();

  await expect(host.locator('[part="panel"]')).toBeHidden();
  expect(await valueOf(page)).toBe("2026-03");
  await expect(host.locator('[part="value"]')).toHaveText("Mar 2026");
});

test("selects a year with year precision", async ({ page }) => {
  await mountPicker(page, {
    label: "Fiscal year",
    precision: "year",
    value: "2026",
    locale: "en-US",
  });

  const host = page.locator("anga-date-picker[data-test]");
  await expect(host.locator('[part="value"]')).toHaveText("2026");
  await host.locator("button.trigger").click();

  const calendar = host.locator("anga-calendar");
  await expect(calendar).toHaveAttribute("view", "year");
  await calendar.locator('button[data-year-value="2021"]').click();

  await expect(host.locator('[part="panel"]')).toBeHidden();
  expect(await valueOf(page)).toBe("2021");
  await expect(host.locator('[part="value"]')).toHaveText("2021");
});

test("the month picker has no serious axe violations", async ({ page }) => {
  await mountPicker(page, {
    label: "Billing month",
    precision: "month",
    value: "2026-12",
    locale: "en-GB",
  });

  const host = page.locator("anga-date-picker[data-test]");
  await host.locator("button.trigger").click();

  const results = await new AxeBuilder({ page }).include("anga-date-picker[data-test]").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
