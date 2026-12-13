import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Every Phase 1 and Phase 2 component needs a working reference page and a
 * live demo. The unit suites cover behaviour; this gate covers the integration
 * that only a real browser sees: registration, rendering and axe.
 */

const pages = [
  ["icon", "Icon", "anga-icon"],
  ["multi-select", "MultiSelect", "anga-multi-select"],
  ["file-upload", "File upload", "anga-file-upload"],
  ["number-input", "Number input", "anga-number-input"],
  ["time-input", "TimeInput", "anga-time-input"],
  ["masked-input", "MaskedInput", "anga-masked-input"],
  ["data-table", "DataTable", "anga-data-table"],
  ["tree", "Tree", "anga-tree"],
  ["infinite-scroll", "InfiniteScroll", "anga-infinite-scroll"],
  ["stepper", "Stepper", "anga-stepper"],
  ["timeline", "Timeline", "anga-timeline"],
  ["tour", "Tour", "anga-tour"],
  ["button-group", "ButtonGroup", "anga-button-group"],
  ["split-button", "SplitButton", "anga-split-button"],
  ["avatar-group", "AvatarGroup", "anga-avatar-group"],
  ["rating", "Rating", "anga-rating"],
  ["descriptions", "Descriptions", "anga-descriptions"],
  ["statistic", "Statistic", "anga-statistic"],
  ["list", "List", "anga-list"],
  ["color-picker", "ColorPicker", "anga-color-picker"],
] as const;

for (const [slug, title, tag] of pages) {
  test(`${slug} has a live reference page`, async ({ page }) => {
    await page.goto(`/docs/#/${slug}`);
    await page.waitForFunction((name) => customElements.get(name) !== undefined, tag, {
      timeout: 15_000,
    });

    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Accessibility" })).toBeVisible();
    // A closed overlay host is attached but hidden, so attachment is the
    // correct registration check for every component family.
    await expect(page.locator(tag).first()).toBeAttached();
  });

  test(`${slug} has no serious axe violations`, async ({ page }) => {
    await page.goto(`/docs/#/${slug}`);
    await page.waitForFunction((name) => customElements.get(name) !== undefined, tag, {
      timeout: 15_000,
    });

    const results = await new AxeBuilder({ page }).include(".docs-page").analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(serious).toEqual([]);
  });
}
