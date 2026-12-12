import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Funnel chart browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/funnel-chart/element.ts", import.meta.url),
);

interface FunnelStageInput {
  id?: string;
  label: string;
  value: number;
}

interface MountOptions {
  stages?: FunnelStageInput[];
  interactive?: boolean;
  orientation?: string;
  label?: string;
}

const baseStages: FunnelStageInput[] = [
  { id: "visit", label: "Visit", value: 1000 },
  { id: "signup", label: "Sign-up", value: 420 },
  { id: "active", label: "Active", value: 260 },
  { id: "buy", label: "Buy", value: 120 },
  { id: "repeat", label: "Repeat", value: 40 },
];

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-funnel-chart") !== undefined);

  await page.evaluate(
    (config) => {
      const element = document.createElement("anga-funnel-chart") as HTMLElement & {
        stages: FunnelStageInput[];
        interactive: boolean;
        orientation: string;
        label: string;
      };
      element.id = "funnel";
      element.label = config.label ?? "Test funnel";
      element.stages = config.stages;
      element.orientation = config.orientation;
      if (config.interactive) element.interactive = true;
      document.body.append(element);
    },
    {
      stages: options.stages ?? baseStages,
      interactive: options.interactive ?? false,
      orientation: options.orientation ?? "vertical",
      label: options.label,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#funnel");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

test("renders stages, the summary and the exact data table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#funnel");

  await expect(host.locator('[part~="bar"]')).toHaveCount(5);
  await expect(host.locator('[part~="svg"]')).toHaveAttribute("role", "img");
  await expect(host.locator('[part~="svg"]')).toHaveAttribute("aria-label", "Test funnel");
  await expect(host.locator('[part~="label"]')).toHaveCount(5);
  await expect(host.locator('[part~="label"]').first()).toHaveText("Visit");

  await expect(host.locator('[part~="summary"]')).toContainText("5 stages");
  await expect(host.locator('[part~="summary"]')).toContainText("Overall conversion");

  await expect(host.locator('[part~="table"] caption')).toContainText("Test funnel");
  await expect(host.locator('[part~="table"] tbody tr')).toHaveCount(5);
  await expect(host.locator('[part~="table"] thead')).toContainText("Share of first");
  await expect(host.locator('[part~="table"] thead')).toContainText("From previous");
  await expect(host.locator('[part~="table"] tbody')).toContainText("Sign-up");

  await expect(host.locator('[part~="legend"]')).toBeVisible();
  await expect(host.locator('[part~="legend-item"]')).toHaveCount(5);
  await expect(host.locator('[part~="legend"]')).toContainText("Visit");
});

test("moves the active stage with the keyboard and announces it", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#funnel");
  const plot = host.locator('[part~="plot"]');
  const status = host.locator('[part~="status"]');

  await expect(plot).toHaveAttribute("role", "application");
  await expect(plot).toHaveAttribute("tabindex", "0");
  await plot.focus();
  await expect(status).toContainText("Visit");
  await expect(status).toContainText("Stage 1 of 5");

  await page.keyboard.press("ArrowDown");
  await expect(status).toContainText("Sign-up");
  await expect(status).toContainText("of the previous stage");

  await page.keyboard.press("ArrowRight");
  await expect(status).toContainText("Active");

  await page.keyboard.press("Home");
  await expect(status).toContainText("Visit");

  await page.keyboard.press("End");
  await expect(status).toContainText("Repeat");

  await page.keyboard.press("Escape");
  await expect(status).toHaveText("");
});

test("Enter emits stage-select with the share and conversion", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { stageDetail?: unknown }).stageDetail = undefined;
    document.querySelector("#funnel")?.addEventListener("stage-select", (event) => {
      (window as unknown as { stageDetail?: unknown }).stageDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const plot = page.locator('#funnel [part~="plot"]');
  await plot.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { stageDetail?: unknown }).stageDetail))
    .toMatchObject({
      id: "repeat",
      label: "Repeat",
      value: 40,
      index: 4,
      share: 0.04,
      conversion: 40 / 120,
    });
});

test("click emits stage-select for the clicked stage", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { stageDetail?: unknown }).stageDetail = undefined;
    document.querySelector("#funnel")?.addEventListener("stage-select", (event) => {
      (window as unknown as { stageDetail?: unknown }).stageDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const plot = page.locator('#funnel [part~="plot"]');
  const box = await plot.boundingBox();
  if (!box) throw new Error("no plot box");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.5);

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { stageDetail?: unknown }).stageDetail))
    .toMatchObject({
      id: "active",
      label: "Active",
      value: 260,
      index: 2,
      share: 0.26,
      conversion: 260 / 420,
    });
});

test("keeps the tooltip inside the host", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#funnel");
  await host.locator('[part~="plot"]').focus();
  await page.keyboard.press("End");

  const tooltip = host.locator('[part~="tooltip"]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("Repeat");
  await expect(tooltip).toContainText("From previous");

  const hostBox = await host.boundingBox();
  const tooltipBox = await tooltip.boundingBox();
  expect(hostBox).not.toBeNull();
  expect(tooltipBox).not.toBeNull();
  if (!hostBox || !tooltipBox) return;
  expect(tooltipBox.x).toBeGreaterThanOrEqual(hostBox.x - 1);
  expect(tooltipBox.y).toBeGreaterThanOrEqual(hostBox.y - 1);
  expect(tooltipBox.x + tooltipBox.width).toBeLessThanOrEqual(hostBox.x + hostBox.width + 1);
  expect(tooltipBox.y + tooltipBox.height).toBeLessThanOrEqual(hostBox.y + hostBox.height + 1);
});

test("renders a horizontal funnel", async ({ page }) => {
  await mount(page, { orientation: "horizontal" });
  const host = page.locator("#funnel");
  await expect(host.locator('[part~="root"]')).toHaveAttribute("data-orientation", "horizontal");
  await expect(host.locator('[part~="bar"]')).toHaveCount(5);
});

test("renders an empty state without stages", async ({ page }) => {
  await mount(page, { stages: [] });
  const host = page.locator("#funnel");

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(host.locator('[part~="bar"]')).toHaveCount(0);
  await expect(host.locator('[part~="summary"]')).toContainText("No data");
  await expect(host.locator('[part~="legend"]')).toBeHidden();
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, { interactive: true });
  const results = await new AxeBuilder({ page }).include("#funnel").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("mounts and interacts without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await mount(page, { interactive: true });
  const plot = page.locator('#funnel [part~="plot"]');
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('#funnel [part~="status"]')).not.toBeEmpty();

  expect(errors).toEqual([]);
});
