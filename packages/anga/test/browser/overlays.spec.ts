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
  await expect(page.locator("anga-combobox [role='group']")).toHaveCount(4);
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
  const panel = page.locator("#actions [role='menu']").first();

  await trigger.click();
  await expect(panel).toBeVisible();
  expect(await panel.evaluate((element) => element.matches(":popover-open"))).toBe(true);
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const [triggerBox, panelBox] = await Promise.all([trigger.boundingBox(), panel.boundingBox()]);
  expect(panelBox!.y).toBeGreaterThan(triggerBox!.y);

  // Focus starts on the first item; ArrowDown moves to Duplicate.
  await expect(page.locator("#actions").getByRole("menuitem")).toHaveCount(5);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(panel).toBeHidden();
  await expect(page.locator("#status")).toContainText("Action: duplicate");
  await expect(trigger).toBeFocused();
});

test("submenu opens toward the inline end and returns the choice", async ({ page }) => {
  const trigger = page.locator("#actions [slot='trigger']");
  const row = page.locator("#actions anga-submenu");
  const rowItem = page.locator("#actions anga-submenu [part='row']");
  const nested = page.locator("#actions anga-submenu [role='menu']");

  await trigger.click();
  await expect(page.locator("#actions [role='menu']").first()).toBeVisible();

  await row.click();
  await expect(nested).toBeVisible();
  await expect(rowItem).toHaveAttribute("aria-expanded", "true");
  expect(await nested.evaluate((element) => element.matches(":popover-open"))).toBe(true);

  const [rowBox, panelBox] = await Promise.all([row.boundingBox(), nested.boundingBox()]);
  expect(panelBox!.x).toBeGreaterThanOrEqual(rowBox!.x + rowBox!.width - 1);

  await page.locator("#actions anga-submenu anga-menu-item[value='link']").click();
  await expect(nested).toBeHidden();
  await expect(page.locator("#actions [role='menu']").first()).toBeHidden();
  await expect(page.locator("#status")).toContainText("Action: link");
  await expect(trigger).toBeFocused();
});

test("submenu mirrors its panel and chevron in RTL", async ({ page }) => {
  await page.evaluate(() => {
    const host = document.createElement("div");
    host.id = "rtl-menu";
    host.dir = "rtl";
    host.style.margin = "2rem";
    host.innerHTML = `
      <anga-menu label="إجراءات">
        <button slot="trigger" type="button">فتح</button>
        <anga-menu-item value="rename">إعادة تسمية</anga-menu-item>
        <anga-submenu label="مشاركة">
          <anga-menu-item value="email">بريد</anga-menu-item>
        </anga-submenu>
      </anga-menu>
    `;
    document.body.append(host);
  });

  const trigger = page.locator("#rtl-menu [slot='trigger']");
  const row = page.locator("#rtl-menu anga-submenu");
  const rowItem = page.locator("#rtl-menu anga-submenu [part='row']");
  const nested = page.locator("#rtl-menu anga-submenu [role='menu']");

  await trigger.click();
  await row.click();
  await expect(nested).toBeVisible();

  const [rowBox, panelBox] = await Promise.all([row.boundingBox(), nested.boundingBox()]);
  expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(rowBox!.x + 1);
  expect(await nested.getAttribute("data-placement")).toBe("left");

  // In RTL the inline-end arrow is ArrowLeft: it opens, ArrowRight collapses.
  await page.keyboard.press("ArrowRight");
  await expect(nested).toBeHidden();
  await expect(rowItem).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowLeft");
  await expect(nested).toBeVisible();
  await expect(rowItem).toHaveAttribute("aria-expanded", "true");

  const mirror = await page.evaluate(() => {
    const submenu = document.querySelector("#rtl-menu anga-submenu")!;
    const chevron = submenu.shadowRoot!.querySelector(".chevron svg")!;
    return getComputedStyle(chevron).transform;
  });
  expect(mirror).toBe("matrix(-1, 0, 0, 1, 0, 0)");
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
