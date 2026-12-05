import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Trace behaviour in a real browser: list semantics, the status words, the
 * composed disclosure toggle and the static row.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/#/trace");
  await page.waitForFunction(() => customElements.get("anga-trace") !== undefined);
});

test("exposes list semantics and the status words", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Trace", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /TraceItem.*anga-trace-item/, level: 3 }),
  ).toBeVisible();

  const semantics = await page.evaluate(() => {
    const trace = document.querySelector("#demo-trace")!;
    const list = trace.shadowRoot!.querySelector('[part~="list"]')!;
    const items = [...trace.querySelectorAll("anga-trace-item")];
    return {
      listRole: list.getAttribute("role"),
      listLabel: list.getAttribute("aria-label"),
      itemRoles: items.map((item) => item.getAttribute("role")),
    };
  });
  expect(semantics.listRole).toBe("list");
  expect(semantics.listLabel).toBe("Agent trace");
  expect(semantics.itemRoles).toEqual(["listitem", "listitem", "listitem", "listitem"]);

  const running = page.locator('#demo-trace anga-trace-item[status="running"]');
  await expect(running.locator("anga-spinner")).toBeVisible();
  await expect(running).toContainText("Running");

  const error = page.locator('#demo-trace anga-trace-item[status="error"]');
  await expect(error).toContainText("Error");
});

test("toggles the detail through the composed disclosure", async ({ page }) => {
  const item = page.locator('#demo-trace anga-trace-item[status="done"]');
  await expect(item).not.toHaveAttribute("open", "");

  await item.locator("summary").click();
  await expect(item).toHaveAttribute("open", "");
  await expect(page.locator("#demo-trace-status")).toContainText("Search the workspace opened.");

  await item.locator("summary").click();
  await expect(item).not.toHaveAttribute("open", "");
  await expect(page.locator("#demo-trace-status")).toContainText("Search the workspace closed.");
});

test("collapsible=false renders a static list item", async ({ page }) => {
  await page.evaluate(() => {
    const item = document.createElement("anga-trace-item");
    item.id = "static-item";
    item.setAttribute("title", "Static step");
    item.setAttribute("status", "done");
    (item as HTMLElement & { collapsible: boolean }).collapsible = false;
    item.textContent = "Detail";
    document.body.append(item);
  });

  const item = page.locator("#static-item");
  await expect(item).toHaveAttribute("role", "listitem");
  await expect(item.locator("summary")).toHaveCount(0);
  await expect(item).toContainText("Static step");
  await expect(item).toContainText("Done");
});

test("the trace docs demo has no serious axe violations", async ({ page }) => {
  const results = await new AxeBuilder({ page }).include("#docs-trace").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
