import { expect, test } from "@playwright/test";

/**
 * The docs pages are generated from the manifests at runtime, so a broken
 * manifest or renderer fails here rather than on the deployed site.
 */

test("docs render a component page and its reference tables", async ({ page }) => {
  await page.goto("/docs/#/input");

  await expect(page.getByRole("heading", { name: "Input", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Properties" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accessibility" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tailwind" })).toBeVisible();

  // Generated rows come from the manifest, not hand-written HTML.
  await expect(page.locator(".docs-table").first()).toContainText("autocomplete");
  await expect(page.locator(".docs-table").first()).toContainText("Requires a value");
});

test("the Tailwind example reaches the shadow root", async ({ page }) => {
  await page.goto("/docs/#/input");

  const radius = await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('anga-input[class*="control-height"]')!;
    const control = host.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!;
    return getComputedStyle(control).borderRadius;
  });

  // `[&::part(control)]:rounded-xl` is 0.75rem in the default scale.
  expect(radius).toBe("12px");
});

test("new form primitives have reference pages", async ({ page }) => {
  const primitives = [
    ["textarea", "anga-textarea"],
    ["select", "anga-select"],
    ["checkbox", "anga-checkbox"],
    ["radio-group", "anga-radio-group"],
  ] as const;

  for (const [slug, tag] of primitives) {
    await page.goto(`/docs/#/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: new RegExp(tag), level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Accessibility" })).toBeVisible();
  }
});

test("docs navigation routes between pages and groups subcomponents", async ({ page }) => {
  await page.goto("/docs/");

  await page.getByRole("link", { name: "Tabs", exact: true }).click();
  await expect(page).toHaveURL(/#\/tabs$/);
  await expect(page.getByRole("heading", { name: "Tabs", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /TabPanel.*anga-tab-panel/, level: 3 }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Dialog", exact: true }).click();
  await expect(page).toHaveURL(/#\/dialog$/);
  await expect(page.getByRole("heading", { name: "Dialog", level: 1 })).toBeVisible();
  await expect(page.locator('nav a[aria-current="page"]')).toHaveText("Dialog");
});

test("docs pages do not overflow a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/#/input");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the skip link focuses the content without leaving the route", async ({ page }) => {
  await page.goto("/docs/#/input");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");

  expect(await page.evaluate(() => document.activeElement?.id)).toBe("docs-main");
  await expect(page).toHaveURL(/#\/input$/);
  await expect(page.getByRole("heading", { name: "Input", level: 1 })).toBeVisible();
});
