import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Progress belongs to the browser suite because the value, the indeterminate
 * animation and computed styles are not meaningful in happy-dom.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/#/progress");
  await page.waitForFunction(() => customElements.get("anga-progress") !== undefined);
});

async function mount(page: Page): Promise<void> {
  await page.evaluate(() => {
    const el = document.createElement("anga-progress");
    el.id = "test-progress";
    el.setAttribute("label", "Uploading");
    el.setAttribute("value", "25");
    el.setAttribute("max", "50");
    el.setAttribute("show-value", "");
    document.body.append(el);
  });

  await page.waitForFunction(() =>
    Boolean(document.querySelector("#test-progress")?.shadowRoot?.querySelector('[part~="track"]')),
  );
}

test("exposes the value and the visible percentage", async ({ page }) => {
  await mount(page);
  const host = page.locator("#test-progress");
  const track = host.locator('[part~="track"]');

  await expect(track).toHaveAttribute("role", "progressbar");
  await expect(track).toHaveAttribute("aria-label", "Uploading");
  await expect(track).toHaveAttribute("aria-valuemin", "0");
  await expect(track).toHaveAttribute("aria-valuemax", "50");
  await expect(track).toHaveAttribute("aria-valuenow", "25");
  await expect(host.locator('[part~="value"]')).toHaveText("50%");

  const inlineSize = await page.evaluate(() => {
    const fill = document
      .querySelector("#test-progress")!
      .shadowRoot!.querySelector<HTMLElement>('[part~="fill"]')!;
    return fill.style.inlineSize;
  });
  expect(inlineSize).toBe("50%");

  // Values clamp to the track.
  await page.evaluate(() => {
    (document.querySelector("#test-progress") as HTMLElement & { value: number }).value = 999;
  });
  await expect(track).toHaveAttribute("aria-valuenow", "50");
});

test("indeterminate drops the value and animates the stripe", async ({ page }) => {
  await mount(page);
  const host = page.locator("#test-progress");
  const track = host.locator('[part~="track"]');

  await page.evaluate(() => {
    (
      document.querySelector("#test-progress") as HTMLElement & { indeterminate: boolean }
    ).indeterminate = true;
  });

  await expect(track).not.toHaveAttribute("aria-valuenow");
  await expect(track).not.toHaveAttribute("aria-valuemax");
  await expect(host.locator('[part~="value"]')).toHaveText("…");

  const animation = await page.evaluate(() => {
    const fill = document
      .querySelector("#test-progress")!
      .shadowRoot!.querySelector<HTMLElement>('[part~="fill"]')!;
    return getComputedStyle(fill).animationName;
  });
  expect(animation).toContain("anga-progress-slide");
});

test("an unlabelled bar is decorative", async ({ page }) => {
  await mount(page);
  const host = page.locator("#test-progress");
  const track = host.locator('[part~="track"]');

  await page.evaluate(() => {
    (document.querySelector("#test-progress") as HTMLElement & { label: string }).label = "";
  });

  await expect(track).toHaveAttribute("aria-hidden", "true");
  await expect(track).not.toHaveAttribute("role");
  await expect(track).not.toHaveAttribute("aria-valuenow");
});

test("the docs demo advances its value", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Progress", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Progress.*anga-progress/, level: 3 }),
  ).toBeVisible();

  const value = () =>
    page.evaluate(
      () => (document.querySelector("#demo-progress") as HTMLElement & { value: number }).value,
    );

  expect(await value()).toBe(40);
  await page.locator("#demo-progress-advance").click();
  await expect.poll(value).toBe(60);
  await expect(page.locator("#demo-progress").locator('[part~="value"]')).toHaveText("60%");
});

test("the progress docs demo has no serious axe violations", async ({ page }) => {
  const results = await new AxeBuilder({ page }).include("#docs-progress").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
