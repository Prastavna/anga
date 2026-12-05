import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Popover behaviour in a real browser: the top layer, positioning, light
 * dismiss, Escape focus return and the optional initial focus.
 */

type ChangeDetail = { open: boolean };

async function mount(page: Page, content = '<p id="content">Source text</p>'): Promise<void> {
  await page.evaluate((inner) => {
    const el = document.createElement("anga-popover");
    el.id = "test-popover";
    el.setAttribute("label", "Citation");
    el.innerHTML = `<button slot="trigger" type="button" id="trigger">Open</button>${inner}`;
    document.body.append(el);

    const log: ChangeDetail[] = [];
    (window as unknown as { popoverLog: ChangeDetail[] }).popoverLog = log;
    el.addEventListener("change", (event) => {
      log.push((event as unknown as CustomEvent<ChangeDetail>).detail);
    });
  }, content);

  await page.waitForFunction(() =>
    Boolean(document.querySelector("#test-popover")?.shadowRoot?.querySelector('[part~="panel"]')),
  );
}

const log = (page: Page): Promise<ChangeDetail[]> =>
  page.evaluate(() => (window as unknown as { popoverLog: ChangeDetail[] }).popoverLog);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/#/popover");
  await page.waitForFunction(() => customElements.get("anga-popover") !== undefined);
});

test("opens in the top layer, positions itself and closes with Escape", async ({ page }) => {
  await mount(page);
  const trigger = page.locator("#test-popover button[slot='trigger']");
  const panel = page.locator("#test-popover").locator('[part~="panel"]');

  await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();

  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toBeVisible();
  expect(await log(page)).toEqual([{ open: true }]);

  const box = await page.evaluate(() => {
    const host = document.querySelector("#test-popover")!;
    const panel = host.shadowRoot!.querySelector<HTMLElement>('[part~="panel"]')!;
    const rect = panel.getBoundingClientRect();
    return {
      popoverOpen: panel.matches(":popover-open"),
      position: getComputedStyle(panel).position,
      top: rect.top,
      left: rect.left,
      inlineSize: rect.width,
      blockSize: rect.height,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
    };
  });
  expect(box.popoverOpen).toBe(true);
  expect(box.position).toBe("fixed");
  expect(box.inlineSize).toBeGreaterThan(0);
  expect(box.blockSize).toBeGreaterThan(0);
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.top).toBeLessThan(box.viewportHeight);
  expect(box.left).toBeLessThan(box.viewportWidth);

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(await log(page)).toEqual([{ open: true }, { open: false }]);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("trigger");
});

test("an outside pointerdown dismisses", async ({ page }) => {
  await mount(page);
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.id = "outside";
    button.textContent = "Outside";
    document.body.append(button);
  });

  const trigger = page.locator("#test-popover button[slot='trigger']");
  const panel = page.locator("#test-popover").locator('[part~="panel"]');

  await trigger.click();
  await expect(panel).toBeVisible();

  await page.locator("#outside").click();
  await expect(panel).toBeHidden();
  expect(await log(page)).toEqual([{ open: true }, { open: false }]);
});

test("focus-on-open and ArrowDown move focus into the panel", async ({ page }) => {
  await mount(page, '<button id="content-action" type="button">Use source</button>');
  const trigger = page.locator("#test-popover button[slot='trigger']");
  const panel = page.locator("#test-popover").locator('[part~="panel"]');

  await page.evaluate(() => {
    (
      document.querySelector("#test-popover") as HTMLElement & { focusOnOpen: boolean }
    ).focusOnOpen = true;
  });
  await trigger.click();
  await expect(panel).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("content-action");

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  await page.evaluate(() => {
    (
      document.querySelector("#test-popover") as HTMLElement & { focusOnOpen: boolean }
    ).focusOnOpen = false;
  });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(panel).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("content-action");
});

test("panel-role=none leaves the content semantics alone", async ({ page }) => {
  await mount(page);
  await page.evaluate(() => {
    (document.querySelector("#test-popover") as HTMLElement & { panelRole: string }).panelRole =
      "none";
  });

  const panel = page.locator("#test-popover").locator('[part~="panel"]');
  await expect(panel).not.toHaveAttribute("role");
  await expect(panel).not.toHaveAttribute("aria-label");
});

test("the docs demo opens and closes", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Popover", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Popover.*anga-popover/, level: 3 }),
  ).toBeVisible();

  const trigger = page.locator("#demo-popover button[slot='trigger']");
  const panel = page.locator("#demo-popover").locator('[part~="panel"]');

  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(page.locator("#demo-popover-status")).toContainText("Citation details opened.");

  await page.locator("#demo-popover-close").click();
  await expect(panel).toBeHidden();
});

test("the popover docs demo has no serious axe violations", async ({ page }) => {
  await page.locator("#demo-popover button[slot='trigger']").click();
  await expect(page.locator("#demo-popover").locator('[part~="panel"]')).toBeVisible();

  const results = await new AxeBuilder({ page }).include("#docs-popover").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
