import { expect, test } from "@playwright/test";

/**
 * The registry renderer is shared by every control, so a missing size rule
 * shows up as a zero or oversized glyph. Traverse the shadow roots and assert a
 * sane box for every visible icon on the reference pages.
 */
const pages = [
  "select",
  "checkbox",
  "checkbox-group",
  "command",
  "number-input",
  "calendar",
  "tree",
  "alert",
  "toast",
  "trace",
  "date-picker",
  "combobox",
  "multi-select",
];

for (const route of pages) {
  test(`${route} renders icons at a usable size`, async ({ page }) => {
    await page.goto(`/docs/#/${route}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const bad = await page.evaluate(() => {
      const failures: Array<{ host: string; width: number; height: number }> = [];
      const walk = (root: Document | ShadowRoot): void => {
        for (const element of root.querySelectorAll("*")) {
          if (element.shadowRoot) walk(element.shadowRoot);
          if (!(element instanceof SVGElement) || !element.classList.contains("anga-icon"))
            continue;
          if (
            !(element.checkVisibility?.({ checkOpacity: false, checkVisibilityCSS: true }) ?? true)
          )
            continue;

          const rect = element.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0 || rect.width > 40 || rect.height > 40) {
            const rootNode = element.getRootNode();
            failures.push({
              host: rootNode instanceof ShadowRoot ? rootNode.host.localName : "light",
              width: Math.round(rect.width * 100) / 100,
              height: Math.round(rect.height * 100) / 100,
            });
          }
        }
      };
      walk(document);
      return failures;
    });

    expect(bad).toEqual([]);
  });
}
