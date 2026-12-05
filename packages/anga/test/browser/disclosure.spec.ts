import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Disclosure behaviour in a real browser: the native summary toggle, keyboard
 * activation, the disabled guard and the controlled open event.
 */

type ChangeDetail = { open: boolean };

async function mount(
  page: Page,
  options: { id: string; summary?: string; disabled?: boolean; content?: string } = {
    id: "test-disclosure",
  },
): Promise<void> {
  await page.evaluate((settings) => {
    const el = document.createElement("anga-disclosure");
    el.id = settings.id;
    el.setAttribute("summary", settings.summary ?? "Details");
    if (settings.disabled) el.setAttribute("disabled", "");
    el.innerHTML = settings.content ?? "<p>Body</p>";
    document.body.append(el);

    const log: ChangeDetail[] = [];
    (window as unknown as { disclosureLog: ChangeDetail[] }).disclosureLog = log;
    el.addEventListener("change", (event) => {
      log.push((event as unknown as CustomEvent<ChangeDetail>).detail);
    });
  }, options);

  await page.waitForFunction(
    (id) => Boolean(document.getElementById(id)?.shadowRoot?.querySelector("summary")),
    options.id,
  );
}

const log = (page: Page): Promise<ChangeDetail[]> =>
  page.evaluate(() => (window as unknown as { disclosureLog: ChangeDetail[] }).disclosureLog);

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/#/disclosure");
  await page.waitForFunction(() => customElements.get("anga-disclosure") !== undefined);
});

test("toggles with pointer, Enter and Space", async ({ page }) => {
  await mount(page);
  const host = page.locator("#test-disclosure");
  const summary = host.locator("summary");

  await expect(host).not.toHaveAttribute("open", "");
  await summary.click();
  await expect(host).toHaveAttribute("open", "");
  expect(await log(page)).toEqual([{ open: true }]);

  await summary.press("Enter");
  await expect(host).not.toHaveAttribute("open", "");
  expect(await log(page)).toEqual([{ open: true }, { open: false }]);

  await summary.press("Space");
  await expect(host).toHaveAttribute("open", "");
  expect(await log(page)).toEqual([{ open: true }, { open: false }, { open: true }]);
});

test("programmatic open changes do not emit change", async ({ page }) => {
  await mount(page);
  const host = page.locator("#test-disclosure");

  await page.evaluate(() => {
    (document.querySelector("#test-disclosure") as HTMLElement & { open: boolean }).open = true;
  });

  await expect(host).toHaveAttribute("open", "");
  // The native toggle event is queued; give it a turn before checking.
  await page.waitForTimeout(100);
  expect(await log(page)).toEqual([]);
});

test("disabled blocks activation and leaves the tab order", async ({ page }) => {
  await mount(page, { id: "disabled-disclosure", disabled: true });
  const host = page.locator("#disabled-disclosure");
  const summary = host.locator("summary");

  await expect(summary).toHaveAttribute("aria-disabled", "true");
  await expect(summary).toHaveAttribute("tabindex", "-1");

  await summary.click();
  await expect(host).not.toHaveAttribute("open", "");

  await summary.evaluate((element) => (element as HTMLElement).focus());
  await page.keyboard.press("Enter");
  await expect(host).not.toHaveAttribute("open", "");
  expect(await log(page)).toEqual([]);
});

test("a summary slot replaces the prop text", async ({ page }) => {
  await mount(page, {
    id: "slot-disclosure",
    summary: "Fallback trigger",
    content: '<strong slot="summary">Custom trigger</strong><p>Body</p>',
  });

  const host = page.locator("#slot-disclosure");
  await expect(host.locator('[slot="summary"]')).toHaveText("Custom trigger");

  const label = await host.evaluate(
    (element) => element.shadowRoot!.querySelector('[part~="label"]')!.textContent,
  );
  expect(label).not.toContain("Fallback trigger");
});

test("the docs demo toggles and reports state", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Disclosure", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Disclosure.*anga-disclosure/, level: 3 }),
  ).toBeVisible();

  const disclosure = page.locator("#demo-disclosure");
  await expect(disclosure).not.toHaveAttribute("open", "");

  await disclosure.locator("summary").first().click();
  await expect(disclosure).toHaveAttribute("open", "");
  await expect(page.locator("#demo-disclosure-status")).toContainText("Reasoning opened.");
});

test("the disclosure docs demo has no serious axe violations", async ({ page }) => {
  const results = await new AxeBuilder({ page }).include("#docs-disclosure").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
