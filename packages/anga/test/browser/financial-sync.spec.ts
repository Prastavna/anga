import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Crosshair and range sync across two real financial charts.
 *
 * The spec imports the source module through Vite's `/@fs` endpoint, so it runs
 * the real chart library without a shared playground registration.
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

interface SyncChart extends HTMLElement {
  bars: Array<{ time: number }>;
  setVisibleRange(range: { from: number; to: number }): void;
  label: string;
  height: number;
  locale: string;
  timeZone: string;
  syncGroup: string;
  syncCrosshair: boolean;
  range: string;
  getVisibleRange(): { from: number; to: number } | null;
  chart: {
    timeScale(): { timeToCoordinate(time: number): number | null };
    setCrosshairPosition?: (price: number, time: number, series: unknown) => void;
    clearCrosshairPosition?: () => void;
  };
}

interface SyncLabels {
  crosshairTimes: number[];
  crosshairClears: number;
}

async function mount(page: Page): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-financial-chart") !== undefined);

  await page.evaluate((data) => {
    for (const id of ["sync-a", "sync-b"]) {
      const element = document.createElement("anga-financial-chart") as SyncChart;
      element.id = id;
      element.label = id === "sync-a" ? "Chart A" : "Chart B";
      element.height = 280;
      element.locale = "en-US";
      element.timeZone = "UTC";
      element.range = "1D";
      element.syncGroup = "browser-crosshair";
      element.syncCrosshair = true;
      element.bars = data;
      element.addEventListener("ready", () => {
        element.dataset.engineReady = "true";
      });
      document.body.append(element);
    }
  }, bars(30));

  await page.waitForFunction(() => {
    for (const id of ["sync-a", "sync-b"]) {
      const element = document.querySelector<HTMLElement>(`#${id}`);
      if (!element?.shadowRoot?.querySelector('[part~="canvas"] canvas')) return false;
      if (element.dataset.engineReady !== "true") return false;
    }
    return true;
  });

  // Record what the peer chart receives from the shared crosshair.
  await page.evaluate(() => {
    const element = document.querySelector("#sync-b") as SyncChart;
    const chart = element.chart;
    const labels: SyncLabels = { crosshairTimes: [], crosshairClears: 0 };
    (window as unknown as { syncLabels: SyncLabels }).syncLabels = labels;

    const set = chart.setCrosshairPosition?.bind(chart);
    if (set) {
      chart.setCrosshairPosition = (price, time, series) => {
        labels.crosshairTimes.push(time);
        set(price, time, series);
      };
    }
    const clear = chart.clearCrosshairPosition?.bind(chart);
    if (clear) {
      chart.clearCrosshairPosition = () => {
        labels.crosshairClears += 1;
        clear();
      };
    }
  });
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function barX(page: Page, id: string, index: number): Promise<number> {
  const x = await page.evaluate(
    ({ id, index }) => {
      const element = document.querySelector(`#${id}`) as SyncChart;
      return element.chart.timeScale().timeToCoordinate(element.bars[index].time);
    },
    { id, index },
  );
  if (x === null) throw new Error("no bar coordinate");
  return x;
}

test("shares the crosshair and the visible range between two charts", async ({ page }) => {
  const errors = watchErrors(page);
  await mount(page);

  const canvasA = page.locator('#sync-a [part~="canvas"]');
  const canvasB = page.locator('#sync-b [part~="canvas"]');
  const boxA = await canvasA.boundingBox();
  if (!boxA) throw new Error("no chart A canvas box");

  // Chart A reports the crosshair time. Chart B applies it through the library.
  // Enter the canvas first: WebKit does not always emit a crosshair move when
  // the pointer jumps straight to a bar from outside the chart.
  const x1 = boxA.x + (await barX(page, "sync-a", 6));
  const y1 = boxA.y + boxA.height * 0.4;

  // The engine attaches its pointer handlers after the ready event. Move in a
  // small loop until chart A reports a crosshair, instead of guessing a delay.
  await expect
    .poll(
      async () => {
        await page.mouse.move(x1 - 1, y1);
        await page.mouse.move(x1, y1);
        return page.evaluate(
          () => (window as unknown as { syncLabels: SyncLabels }).syncLabels.crosshairTimes.length,
        );
      },
      { timeout: 15_000, intervals: [100, 200, 400] },
    )
    .toBeGreaterThan(0);

  const firstTime = await page.evaluate(
    () =>
      (window as unknown as { syncLabels: SyncLabels }).syncLabels.crosshairTimes.at(-1) ?? null,
  );
  expect(Number.isFinite(firstTime)).toBe(true);

  const x2 = boxA.x + (await barX(page, "sync-a", 12));
  await expect
    .poll(
      async () => {
        await page.mouse.move(x2 - 1, boxA.y + boxA.height * 0.45);
        await page.mouse.move(x2, boxA.y + boxA.height * 0.45);
        return page.evaluate(
          () =>
            (window as unknown as { syncLabels: SyncLabels }).syncLabels.crosshairTimes.at(-1) ??
            null,
        );
      },
      { timeout: 15_000, intervals: [100, 200, 400] },
    )
    .not.toBe(firstTime);

  // Leaving chart A clears the crosshair on chart B.
  await page.mouse.move(8, 8);
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { syncLabels: SyncLabels }).syncLabels.crosshairClears,
      ),
    )
    .toBeGreaterThan(0);

  // Zoom chart A first, so a pan has room to move the window.
  const before = await page.evaluate(() => {
    const element = document.querySelector("#sync-a") as SyncChart;
    return element.getVisibleRange();
  });
  const centre = { x: boxA.x + boxA.width * 0.55, y: boxA.y + boxA.height * 0.5 };
  await canvasA.hover();
  await page.evaluate(() => {
    const element = document.querySelector("#sync-a") as SyncChart;
    const bars = element.bars;
    const from = bars[bars.length - 15]?.time;
    const to = bars[bars.length - 1]?.time;
    if (from === undefined || to === undefined) throw new Error("not enough bars");
    element.setVisibleRange({ from, to });
  });

  await expect
    .poll(() =>
      page.evaluate(
        (initialSpan) => {
          const a = (document.querySelector("#sync-a") as SyncChart).getVisibleRange();
          const b = (document.querySelector("#sync-b") as SyncChart).getVisibleRange();
          if (!a || !b) return false;
          return (
            Math.abs(a.from - b.from) <= 60 &&
            Math.abs(a.to - b.to) <= 60 &&
            a.to - a.from < initialSpan
          );
        },
        (before?.to ?? 0) - (before?.from ?? 0),
      ),
    )
    .toBe(true);

  const zoomed = await page.evaluate(() => {
    const element = document.querySelector("#sync-a") as SyncChart;
    return element.getVisibleRange();
  });

  // Pan chart A and compare both visible ranges. WebKit needs the drag to
  // start from a resting pointer, so settle first and move in two stages.
  await page.waitForTimeout(150);
  await page.mouse.move(centre.x, centre.y);
  await page.mouse.down();
  await page.mouse.move(centre.x - 40, centre.y, { steps: 4 });
  await page.mouse.move(centre.x - 140, centre.y, { steps: 8 });
  await page.mouse.up();

  // The library snaps an applied range to whole bars, so allow one bar of
  // drift between the two charts.
  await expect
    .poll(
      () =>
        page.evaluate(
          ({ zoomedFrom, barSeconds }) => {
            const a = (document.querySelector("#sync-a") as SyncChart).getVisibleRange();
            const b = (document.querySelector("#sync-b") as SyncChart).getVisibleRange();
            if (!a || !b) return { equal: false, changed: false };
            return {
              equal: Math.abs(a.from - b.from) <= barSeconds && Math.abs(a.to - b.to) <= barSeconds,
              changed: Math.abs(a.from - zoomedFrom) > 1,
            };
          },
          { zoomedFrom: zoomed?.from ?? 0, barSeconds: 60 },
        ),
      { timeout: 10_000 },
    )
    .toMatchObject({ equal: true, changed: true });

  const ranges = await page.evaluate(() => {
    const a = (document.querySelector("#sync-a") as SyncChart).getVisibleRange();
    const b = (document.querySelector("#sync-b") as SyncChart).getVisibleRange();
    return { a, b };
  });
  expect(ranges.a).not.toBeNull();
  expect(ranges.b).not.toBeNull();
  expect(Math.abs(ranges.b!.from - ranges.a!.from)).toBeLessThanOrEqual(60);
  expect(Math.abs(ranges.b!.to - ranges.a!.to)).toBeLessThanOrEqual(60);
  expect(await canvasB.count()).toBe(1);

  const results = await new AxeBuilder({ page }).include("#sync-a").include("#sync-b").analyze();
  expect(results.violations).toEqual([]);
  expect(errors).toEqual([]);
});
