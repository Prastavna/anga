import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Financial indicator browser suite.
 *
 * The source module is imported through Vite's `/@fs` endpoint, so the spec
 * runs the real canvas engine without editing shared playground files.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/financial-chart/element.ts", import.meta.url),
);

const startTime = Date.UTC(2026, 0, 5, 9, 30) / 1000;

function bars(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const open = 100 + Math.sin(index / 6) * 4;
    const close = open + Math.cos(index / 4) * 1.5;
    return {
      time: startTime + index * 60,
      open,
      high: Math.max(open, close) + 1,
      low: Math.min(open, close) - 1,
      close,
      volume: 1000 + index * 10,
    };
  });
}

async function mount(page: Page): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-financial-chart") !== undefined);

  await page.evaluate((data) => {
    const element = document.createElement("anga-financial-chart") as HTMLElement & {
      bars: unknown;
      overlays: unknown;
      panes: unknown;
      volume: unknown;
      label: string;
      height: number;
      locale: string;
      timeZone: string;
      range: string;
    };
    element.id = "financial";
    element.label = "Apple";
    element.height = 520;
    element.locale = "en-US";
    element.timeZone = "UTC";
    element.range = "1D";
    element.bars = data;
    element.volume = { visible: true, pane: false };
    element.overlays = [
      { id: "sma", kind: "sma", period: 5 },
      { id: "bb", kind: "bollinger", period: 20, multiplier: 2, color: "#123456" },
      { id: "vwap", kind: "vwap", reset: "day" },
    ];
    element.panes = [
      { id: "atr", period: 14, height: 80 },
      { id: "stochastic", period: 14, smoothK: 3, smoothD: 3, height: 90 },
      { id: "rsi", period: 5, height: 80 },
      { id: "macd", height: 90 },
    ];
    document.body.append(element);
  }, bars(60));

  await page.waitForFunction(() => {
    const element = document.querySelector("#financial");
    return Boolean(element?.shadowRoot?.querySelector('[part~="canvas"] canvas'));
  });
}

test("mounts every new indicator and keeps the accessible table", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await mount(page);
  const host = page.locator("#financial");

  await expect(host.locator('[part~="canvas"] canvas').first()).toBeVisible();
  await expect(host.locator('[part~="error"]')).toBeHidden();

  const geometry = await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      chart: {
        panes?: () => Array<{ getSeries?: () => unknown[] }>;
      } | null;
    };
    const panes = element.chart?.panes?.() ?? [];
    return {
      paneCount: panes.length,
      seriesCounts: panes.map((pane) => pane.getSeries?.().length ?? 0),
      canvasCount: element.shadowRoot?.querySelectorAll('[part~="canvas"] canvas').length ?? 0,
    };
  });
  expect(geometry.canvasCount).toBeGreaterThan(0);
  expect(geometry.paneCount).toBe(5);
  expect(geometry.seriesCounts.slice(1)).toEqual([1, 2, 1, 3]);

  const table = host.locator('[part~="data-table"] thead');
  await expect(table).toContainText("Bollinger middle 20");
  await expect(table).toContainText("Bollinger upper 20");
  await expect(table).toContainText("Bollinger lower 20");
  await expect(table).toContainText("VWAP");
  await expect(table).toContainText("SMA 5");
  await expect(table).toContainText("ATR 14");
  await expect(table).toContainText("Stochastic %K 14");
  await expect(table).toContainText("Stochastic %D 14");
  await expect(table).toContainText("RSI 5");
  await expect(table).toContainText("MACD Signal");
  await expect(host.locator('[part~="data-table"] tbody tr')).toHaveCount(30);
  await expect(host.locator('[part~="data-table"] caption')).toContainText("last 30 of 60");

  expect(errors).toEqual([]);
});

test("has no serious axe violations", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await mount(page);
  const results = await new AxeBuilder({ page }).include("#financial").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
  expect(errors).toEqual([]);
});
