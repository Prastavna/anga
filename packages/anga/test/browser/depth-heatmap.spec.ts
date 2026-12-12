import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Depth chart heatmap browser suite.
 *
 * The element is imported through Vite's `/@fs` endpoint, so the shared
 * playground entry does not need a new registration.
 */

const elementPath = fileURLToPath(new URL("../../src/web/depth-chart/element.ts", import.meta.url));

interface BookLevel {
  price: number;
  size: number;
}

interface BookSnapshot {
  time: number;
  bids: BookLevel[];
  asks: BookLevel[];
}

function history(count = 8): BookSnapshot[] {
  return Array.from({ length: count }, (_, index) => {
    const mid = 100 + index * 0.1;
    return {
      time: 1_767_000_000 + index * 60,
      bids: [
        { price: mid - 0.5, size: 1 + index * 0.4 },
        { price: mid - 1, size: 2 + index * 0.5 },
        { price: mid - 2, size: 3 + index * 0.3 },
        { price: mid - 3, size: 1.5 + index * 0.2 },
      ],
      asks: [
        { price: mid + 0.5, size: 1.2 + index * 0.3 },
        { price: mid + 1, size: 2.2 + index * 0.4 },
        { price: mid + 2, size: 3.2 + index * 0.2 },
        { price: mid + 3, size: 1.8 + index * 0.1 },
      ],
    };
  });
}

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function mountHeatmap(page: Page): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-depth-chart") !== undefined);

  await page.evaluate((snapshots) => {
    const element = document.createElement("anga-depth-chart") as HTMLElement & {
      heatmap: boolean;
      label: string;
      height: number;
      historyLimit: number;
      pricePrecision: number;
      quantityPrecision: number;
      setBookHistory: (value: unknown) => void;
    };
    element.id = "depth-heatmap";
    element.style.width = "720px";
    element.label = "Test depth heatmap";
    element.heatmap = true;
    element.height = 240;
    element.historyLimit = 50;
    element.pricePrecision = 2;
    element.quantityPrecision = 3;
    document.body.append(element);
    element.setBookHistory(snapshots);
  }, history());

  await page.waitForFunction(() => {
    const host = document.querySelector("#depth-heatmap");
    const layer = host?.shadowRoot?.querySelector('[part~="heatmap"]');
    return Boolean(layer) && !layer?.hasAttribute("hidden");
  });
  await page.waitForFunction(() => {
    const host = document.querySelector("#depth-heatmap");
    return (host?.shadowRoot?.querySelectorAll('rect[part~="heatmap-cell"]').length ?? 0) > 0;
  });
}

test("renders heatmap cells and the time axis", async ({ page }) => {
  const errors = watchConsole(page);
  await mountHeatmap(page);
  const host = page.locator("#depth-heatmap");

  await expect(host.locator('[part~="heatmap"]')).toBeVisible();
  const cells = host.locator('rect[part~="heatmap-cell"]');
  expect(await cells.count()).toBeGreaterThan(0);
  await expect(host.locator('[part~="heatmap-mid"]')).toBeVisible();
  await expect(host.locator('[part~="heatmap-time-axis"]')).toBeVisible();
  await expect(host.locator('[part~="heatmap-legend"]')).toBeVisible();
  await expect(host.locator('[part~="heatmap-legend"]')).toContainText("Bid");
  await expect(host.locator('[part~="heatmap-legend"]')).toContainText("Ask");
  await expect(host.locator('[part~="summary"]')).toContainText("Strongest");
  await expect(host.locator('[part~="summary"]')).toContainText("Newest mid");
  await expect(host.locator('[part~="table"] tbody tr').first()).toContainText("Bid");

  const results = await new AxeBuilder({ page }).include("#depth-heatmap").analyze();
  expect(results.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test("keeps the tooltip inside the host and emits cell-select on click", async ({ page }) => {
  const errors = watchConsole(page);
  await mountHeatmap(page);
  const host = page.locator("#depth-heatmap");
  const plot = host.locator(".plot");

  await page.evaluate(() => {
    const element = document.querySelector("#depth-heatmap");
    (window as unknown as { cellDetail?: unknown }).cellDetail = null;
    element?.addEventListener("cell-select", (event) => {
      (window as unknown as { cellDetail?: unknown }).cellDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const box = await plot.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
  const tooltip = host.locator('[part~="tooltip"]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("Time");
  await expect(tooltip).toContainText("Price");
  await expect(tooltip).toContainText("Size");

  const tooltipBox = await tooltip.boundingBox();
  const hostBox = await host.boundingBox();
  expect(tooltipBox).not.toBeNull();
  expect(hostBox).not.toBeNull();
  if (tooltipBox && hostBox) {
    expect(tooltipBox.x).toBeGreaterThanOrEqual(hostBox.x - 1);
    expect(tooltipBox.y).toBeGreaterThanOrEqual(hostBox.y - 1);
    expect(tooltipBox.x + tooltipBox.width).toBeLessThanOrEqual(hostBox.x + hostBox.width + 1);
    expect(tooltipBox.y + tooltipBox.height).toBeLessThanOrEqual(hostBox.y + hostBox.height + 1);
  }

  await plot.click({ position: { x: box.width * 0.4, y: box.height * 0.5 } });
  const detail = await page.evaluate(
    () => (window as unknown as { cellDetail?: Record<string, unknown> }).cellDetail ?? null,
  );
  expect(detail).not.toBeNull();
  expect(detail?.side === "bid" || detail?.side === "ask").toBe(true);
  expect(typeof detail?.time).toBe("number");
  expect(typeof detail?.price).toBe("number");
  expect(typeof detail?.size).toBe("number");
  expect(typeof detail?.cumulative).toBe("number");
  expect(errors).toEqual([]);
});

test("heatmap off still draws the cumulative depth areas", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-depth-chart") !== undefined);

  await page.evaluate(() => {
    const element = document.createElement("anga-depth-chart") as HTMLElement & {
      bids: BookLevel[];
      asks: BookLevel[];
      label: string;
    };
    element.id = "depth-lines";
    element.label = "Test depth lines";
    element.bids = [
      { price: 100, size: 2 },
      { price: 99, size: 3 },
    ];
    element.asks = [
      { price: 101, size: 1.5 },
      { price: 102, size: 4 },
    ];
    document.body.append(element);
  });

  await page.waitForFunction(() => {
    const host = document.querySelector("#depth-lines");
    const area = host?.shadowRoot?.querySelector('[part~="bid-area"]');
    return Boolean(area) && !area?.hasAttribute("hidden");
  });

  const host = page.locator("#depth-lines");
  await expect(host.locator('[part~="bid-area"]')).toBeVisible();
  await expect(host.locator('[part~="ask-area"]')).toBeVisible();
  await expect(host.locator('[part~="heatmap"]')).toBeHidden();
  await expect(host.locator('[part~="heatmap-legend"]')).toBeHidden();
  expect(errors).toEqual([]);
});
