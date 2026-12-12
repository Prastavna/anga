import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Chart axes browser suite.
 *
 * The spec imports the source element through Vite's `/@fs` endpoint, so it
 * does not depend on the shared playground registry.
 */

const elementPath = fileURLToPath(new URL("../../src/web/chart/element.ts", import.meta.url));

interface SeriesOption {
  id?: string;
  name?: string;
  data: (number | null)[];
  type?: "line" | "area" | "bar";
  axis?: "left" | "right";
  curve?: "linear" | "step";
  tone?: string;
}

interface MountOptions {
  type?: string;
  label?: string;
  labels?: string[];
  series?: SeriesOption[];
  rightMin?: number;
  rightMax?: number;
  rtl?: boolean;
}

async function loadElement(page: Page): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.evaluate(async (path) => {
        await import(/* @vite-ignore */ `/@fs${path}`);
      }, elementPath);
      return;
    } catch {
      await page.waitForLoadState("domcontentloaded");
      await page.waitForTimeout(150);
    }
  }
  throw new Error("Could not load the chart element.");
}

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await loadElement(page);
  await page.waitForFunction(() => customElements.get("anga-chart") !== undefined);

  await page.evaluate(
    (config) => {
      document.documentElement.dir = config.rtl ? "rtl" : "ltr";
      document.body.style.margin = "0";
      const element = document.createElement("anga-chart") as HTMLElement & {
        type: string;
        label: string;
        labels: string[];
        series: SeriesOption[];
        rightMin: number;
        rightMax: number;
        height: number;
        showGrid: boolean;
      };
      element.id = "chart";
      element.style.inlineSize = "760px";
      element.type = config.type;
      element.label = config.label;
      element.labels = config.labels;
      element.series = config.series;
      element.rightMin = config.rightMin;
      element.rightMax = config.rightMax;
      element.height = 320;
      element.showGrid = true;
      document.body.append(element);
    },
    {
      type: options.type ?? "line",
      label: options.label ?? "Test chart",
      labels: options.labels ?? ["Mon", "Tue", "Wed", "Thu"],
      series: options.series ?? [],
      rightMin: options.rightMin ?? 0,
      rightMax: options.rightMax ?? 0,
      rtl: options.rtl ?? false,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#chart");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

function twoAxisSeries(): SeriesOption[] {
  return [
    { id: "orders", name: "Orders", data: [120, 156, 148, 182], tone: "series-1" },
    {
      id: "conversion",
      name: "Conversion",
      data: [2.1, 2.4, 2.2, 2.8],
      type: "line",
      axis: "right",
      curve: "step",
      tone: "series-2",
    },
    {
      id: "rate",
      name: "Rate",
      data: [1.4, 1.5, 1.7, 1.9],
      type: "line",
      axis: "right",
      tone: "series-3",
    },
  ];
}

test("renders right-axis labels inside the host", async ({ page }) => {
  await mount(page, { series: twoAxisSeries() });
  const host = page.locator("#chart");
  const root = host.locator('[part~="root"]');
  const rightAxis = host.locator('[part~="right-axis"]');
  const labels = rightAxis.locator(".y-axis-label");

  await expect(rightAxis).toBeVisible();
  await expect(labels.first()).toBeVisible();
  const count = await labels.count();
  expect(count).toBeGreaterThan(1);

  const rootBox = await root.boundingBox();
  expect(rootBox).not.toBeNull();
  const rightBox = await rightAxis.boundingBox();
  expect(rightBox).not.toBeNull();
  // LTR: the right gutter sits on the visual right.
  expect(rightBox!.x).toBeGreaterThan(rootBox!.x + rootBox!.width / 2);
  expect(rightBox!.x + rightBox!.width).toBeLessThanOrEqual(rootBox!.x + rootBox!.width + 0.5);

  for (let index = 0; index < count; index += 1) {
    const label = await labels.nth(index).boundingBox();
    expect(label).not.toBeNull();
    expect(label!.x).toBeGreaterThanOrEqual(rootBox!.x - 0.5);
    expect(label!.x + label!.width).toBeLessThanOrEqual(rootBox!.x + rootBox!.width + 0.5);
    expect(label!.y).toBeGreaterThanOrEqual(rootBox!.y - 0.5);
    expect(label!.y + label!.height).toBeLessThanOrEqual(rootBox!.y + rootBox!.height + 0.5);
  }

  await expect(host.locator("thead")).toContainText("Conversion (right axis)");
});

test("mirrors the gutters in RTL", async ({ page }) => {
  await mount(page, { series: twoAxisSeries(), rtl: true });
  const host = page.locator("#chart");
  const root = host.locator('[part~="root"]');
  const leftAxis = host.locator('[part~="y-axis"]');
  const rightAxis = host.locator('[part~="right-axis"]');

  const rootBox = (await root.boundingBox())!;
  const leftBox = (await leftAxis.boundingBox())!;
  const rightBox = (await rightAxis.boundingBox())!;

  expect(leftBox.x).toBeGreaterThan(rootBox.x + rootBox.width / 2);
  expect(rightBox.x).toBeLessThan(rootBox.x + rootBox.width / 2);
});

test("paints stacked-area bands", async ({ page }) => {
  await mount(page, {
    type: "stacked-area",
    labels: ["Q1", "Q2", "Q3", "Q4"],
    series: [
      { id: "direct", name: "Direct", data: [30, 34, 32, 38], tone: "series-1" },
      { id: "search", name: "Search", data: [18, 22, 24, 27], tone: "series-2" },
      { id: "social", name: "Social", data: [8, 10, 12, 14], tone: "series-3" },
    ],
  });

  const host = page.locator("#chart");
  const areas = host.locator('[part~="area"] path');
  await expect(areas).toHaveCount(3);

  const painted = await page.evaluate(() => {
    const root = (document.querySelector("#chart") as HTMLElement).shadowRoot;
    const paths = Array.from(root?.querySelectorAll<SVGPathElement>('[part~="area"] path') ?? []);
    return paths.map((path) => {
      const box = path.getBBox();
      return {
        d: path.getAttribute("d") ?? "",
        width: box.width,
        height: box.height,
        opacity: Number(getComputedStyle(path).fillOpacity),
      };
    });
  });

  expect(painted).toHaveLength(3);
  for (const band of painted) {
    expect(band.d).toContain("Z");
    expect(band.width).toBeGreaterThan(0);
    expect(band.height).toBeGreaterThan(0);
    expect(band.opacity).toBeGreaterThan(0);
  }
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, { series: twoAxisSeries() });
  const results = await new AxeBuilder({ page }).include("#chart").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("mounts and updates without console errors", async ({ page }) => {
  const errors: string[] = [];
  // WebKit reports a ResizeObserver delivery loop as an error. The chart is
  // already laid out at this point and the message is browser noise.
  const benign = /ResizeObserver loop completed with undelivered notifications/;
  page.on("console", (message) => {
    if (message.type() === "error" && !benign.test(message.text())) errors.push(message.text());
  });
  page.on("pageerror", (error) => {
    if (!benign.test(error.message)) errors.push(error.message);
  });

  await mount(page, { series: twoAxisSeries() });
  await page.evaluate(() => {
    const element = document.querySelector("#chart") as HTMLElement & {
      rightMax: number;
      series: SeriesOption[];
    };
    element.rightMax = 10;
    element.series = [
      ...element.series,
      {
        id: "late",
        name: "Late",
        data: [4.2, 4.4, 4.8, 5.1],
        type: "line",
        axis: "right",
      },
    ];
  });

  await expect(page.locator('#chart [part~="right-axis"] .y-axis-label').first()).toBeVisible();
  expect(errors).toEqual([]);
});
