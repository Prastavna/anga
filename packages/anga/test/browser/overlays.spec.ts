import { expect, test } from "@playwright/test";

/**
 * Top-layer behaviour that happy-dom cannot model: the popover surfaces must be
 * visible, positioned against their anchor, and dismissible.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-combobox") !== undefined);
});

test("combobox listbox is a visible top-layer surface under the control", async ({ page }) => {
  const input = page.locator("anga-combobox input");
  const popup = page.locator("anga-combobox .popup");

  await input.click();
  await expect(popup).toBeVisible();
  expect(await popup.evaluate((element) => element.matches(":popover-open"))).toBe(true);

  const [controlBox, popupBox] = await Promise.all([
    page.locator("anga-combobox .control").boundingBox(),
    popup.boundingBox(),
  ]);
  expect(popupBox!.y).toBeGreaterThanOrEqual(controlBox!.y + controlBox!.height - 1);
  // The listbox is start-aligned with the control, not pinned to the viewport.
  expect(Math.abs(popupBox!.x - controlBox!.x)).toBeLessThanOrEqual(1);

  await expect(page.locator("anga-combobox [role='option']")).toHaveCount(5);
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("anga-combobox [data-active='true']")).toHaveCount(1);

  // aria-activedescendant resolves inside the same shadow root.
  const activeId = await input.getAttribute("aria-activedescendant");
  expect(activeId).toBeTruthy();
  expect(
    await page.evaluate(
      (id) =>
        Boolean(document.querySelector("anga-combobox")?.shadowRoot?.querySelector(`[id="${id}"]`)),
      activeId,
    ),
  ).toBe(true);

  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
});

test("menu opens in the top layer, moves focus and selects", async ({ page }) => {
  const trigger = page.locator("#actions [slot='trigger']");
  const panel = page.locator("#actions [role='menu']");

  await trigger.click();
  await expect(panel).toBeVisible();
  expect(await panel.evaluate((element) => element.matches(":popover-open"))).toBe(true);
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const [triggerBox, panelBox] = await Promise.all([trigger.boundingBox(), panel.boundingBox()]);
  expect(panelBox!.y).toBeGreaterThan(triggerBox!.y);

  // Focus starts on the first item; ArrowDown moves to Duplicate.
  await expect(page.locator("#actions").getByRole("menuitem")).toHaveCount(4);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(panel).toBeHidden();
  await expect(page.locator("#status")).toContainText("Action: duplicate");
  await expect(trigger).toBeFocused();
});

test("tooltip shows above the trigger on focus and dismisses with Escape", async ({ page }) => {
  const trigger = page.locator("anga-tooltip button");
  const bubble = page.locator("anga-tooltip [role='tooltip']");

  // The description is a light-DOM node, so the accessible tree can resolve it.
  await expect(trigger).toHaveAccessibleDescription(
    "Archived projects can be restored for 30 days.",
  );

  await trigger.focus();
  await expect(bubble).toBeVisible();

  const [triggerBox, bubbleBox] = await Promise.all([trigger.boundingBox(), bubble.boundingBox()]);
  expect(bubbleBox!.y + bubbleBox!.height).toBeLessThanOrEqual(triggerBox!.y + 1);

  await page.keyboard.press("Escape");
  await expect(bubble).toBeHidden();

  // Clicking focuses the trigger but must not open a tooltip.
  await trigger.click();
  await expect(bubble).toBeHidden();
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-tooltip") as HTMLElement & { open: boolean }).open,
    ),
  ).toBe(false);
});
