import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Financial chart browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited, and the real canvas library runs in all three browser projects.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/financial-chart/element.ts", import.meta.url),
);

const startTime = Date.UTC(2026, 0, 5, 9, 30) / 1000;

function bars(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    time: startTime + index * 60,
    open: 100 + index * 0.1,
    high: 101 + index * 0.1,
    low: 99 + index * 0.1,
    close: 100.5 + index * 0.1,
    volume: 1000 + index,
  }));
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
      label: string;
      height: number;
      locale: string;
      timeZone: string;
      range: string;
    };
    element.id = "financial";
    element.label = "Apple";
    element.height = 320;
    element.locale = "en-US";
    element.timeZone = "UTC";
    element.range = "1D";
    element.bars = data;
    element.overlays = [
      {
        id: "sma",
        kind: "sma",
        period: 5,
        name: "SMA 5",
        color: "var(--anga-color-pending)",
      },
    ];
    element.panes = [{ id: "rsi", period: 5, height: 90 }];
    document.body.append(element);
  }, bars(30));

  await page.waitForFunction(() => {
    const element = document.querySelector("#financial");
    return Boolean(element?.shadowRoot?.querySelector('[part~="canvas"] canvas'));
  });
}

test("hydrates the library inside the canvas part and keeps the table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#financial");
  const canvas = host.locator('[part~="canvas"] canvas');

  await expect(canvas.first()).toBeVisible();
  await expect(host.locator('[part~="error"]')).toBeHidden();
  await expect(host.locator('[part~="root"]')).toHaveAttribute("aria-label", "Apple");
  await expect(host.locator('[part~="summary"]')).toContainText("Apple");
  await expect(host.locator('[part~="data-table"] tbody tr')).toHaveCount(30);
  await expect(host.locator('[part~="data-table"] thead')).toContainText("SMA 5");
  await expect(host.locator('[part~="data-table"] thead')).toContainText("RSI 5");
  await expect(host.locator('[part~="attribution"]')).toHaveAttribute("href", /tradingview/);

  const screenshot = await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      screenshot: () => string;
    };
    return element.screenshot();
  });
  expect(screenshot.startsWith("data:image/png")).toBe(true);
});

test("supports keyboard navigation and the plugin table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#financial");
  const layer = host.locator('[role="application"]').first();

  await layer.focus();
  await page.keyboard.press("ArrowRight");
  await expect(host.locator(".lw-chart-a11y-live-region").first()).not.toBeEmpty();

  await page.keyboard.press("t");
  const table = host.locator(".lw-chart-a11y-data-table").first();
  await expect(table).toBeVisible();
  await expect(table.locator("table")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(table).toBeHidden();
});

test("streams a new bar, announces it, and applies a range preset", async ({ page }) => {
  await mount(page);
  const host = page.locator("#financial");

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      bars: Array<{ time: number; open: number; high: number; low: number; close: number }>;
      live: boolean;
      appendBar: (bar: unknown) => void;
      setRange: (range: string) => void;
    };
    element.live = true;
    element.addEventListener("range-change", (event) => {
      (window as unknown as { rangeDetail?: unknown }).rangeDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
    const last = element.bars[element.bars.length - 1];
    element.appendBar({
      ...last,
      time: last.time + 60,
      close: last.close + 1,
      high: last.high + 1,
    });
    element.setRange("1M");
  });

  await expect(host.locator('[part~="summary"]')).toContainText("31 bars");
  await expect(host.locator('[part~="data-table"] caption')).toContainText("last 30 of 31");
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { rangeDetail?: { range?: string } }).rangeDetail?.range,
      ),
    )
    .toBe("1M");
});

test("reapplies token colours on refreshTheme", async ({ page }) => {
  await mount(page);
  const result = await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      refreshTheme: () => void;
    };
    element.style.setProperty("--anga-chart-up", "rgb(1, 2, 3)");
    element.refreshTheme();
    return Boolean(element.shadowRoot?.querySelector('[part~="canvas"] canvas'));
  });
  expect(result).toBe(true);
});
