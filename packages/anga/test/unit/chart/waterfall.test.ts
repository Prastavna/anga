import { describe, expect, it } from "vite-plus/test";
import {
  normalizeWaterfall,
  waterfallDomain,
  waterfallGeometry,
  waterfallSummary,
  waterfallTable,
  waterfallType,
} from "../../../src/web/chart/core/waterfall.ts";
import { AngaWaterfallChart } from "../../../src/web/waterfall-chart/element.ts";
import { waterfallChartManifest } from "../../../src/web/waterfall-chart/manifest.ts";

function finiteItems(count: number): { label: string; value: number }[] {
  const items: { label: string; value: number }[] = [];
  for (let index = 0; index < count; index += 1) {
    items.push({ label: `Item ${index + 1}`, value: index % 3 === 0 ? -1 : 2 });
  }
  return items;
}

function assertFiniteBar(bar: { x: number; y: number; width: number; height: number }): void {
  expect(Number.isFinite(bar.x)).toBe(true);
  expect(Number.isFinite(bar.y)).toBe(true);
  expect(Number.isFinite(bar.width)).toBe(true);
  expect(Number.isFinite(bar.height)).toBe(true);
}

describe("waterfall model", () => {
  it("adds increases, subtracts decreases and keeps a total still", () => {
    const model = normalizeWaterfall([
      { id: "revenue", label: "Revenue", value: 100, type: "increase" },
      { label: "Cost", value: -40 },
      { label: "Marketing", value: 30, type: "decrease" },
      { label: "Total", value: 0, type: "total" },
      { label: "Refund", value: 10, type: "decrease" },
    ]);

    expect(model.items.map((item) => [item.start, item.end])).toEqual([
      [0, 100],
      [100, 60],
      [60, 30],
      [30, 30],
      [30, 20],
    ]);
    expect(model.items[1]?.type).toBe("decrease");
    expect(model.items[1]?.value).toBe(-40);
    expect(model.items[2]?.value).toBe(-30);
    expect(model.items[3]?.value).toBe(30);
    expect(model.total).toBe(20);
    expect(model.items[0]?.id).toBe("revenue");
    expect(model.items[1]?.id).toBe("item-2");
    expect(model.items.map((item) => item.tone)).toEqual([
      "gain",
      "danger",
      "danger",
      "accent",
      "danger",
    ]);
  });

  it("infers a missing type from the sign", () => {
    expect(waterfallType(undefined, 10)).toBe("increase");
    expect(waterfallType(undefined, -10)).toBe("decrease");
    expect(waterfallType(undefined, 0)).toBe("increase");
    expect(waterfallType("total", -10)).toBe("total");

    const model = normalizeWaterfall([
      { label: "Up", value: 10 },
      { label: "Down", value: -5 },
      { label: "Zero", value: 0 },
    ]);
    expect(model.items.map((item) => item.type)).toEqual(["increase", "decrease", "increase"]);
  });

  it("tracks a running total below zero", () => {
    const model = normalizeWaterfall([
      { label: "Start", value: 50 },
      { label: "Loss", value: -120 },
    ]);

    expect(model.items[1]?.start).toBe(50);
    expect(model.items[1]?.end).toBe(-70);
    expect(model.total).toBe(-70);
    expect(model.domain).toEqual({ min: -70, max: 50 });
  });

  it("reads non-finite values as zero and keeps labels", () => {
    const model = normalizeWaterfall([
      { label: "", value: Number.NaN },
      { label: "Infinite", value: Number.NEGATIVE_INFINITY },
    ]);

    expect(model.items.map((item) => item.value)).toEqual([0, 0]);
    expect(model.items[0]?.label).toBe("Item 1");
    expect(model.items[1]?.label).toBe("Infinite");
    expect(model.items.every((item) => Number.isFinite(item.end))).toBe(true);
  });

  it("handles empty and missing data", () => {
    expect(normalizeWaterfall(undefined).items).toEqual([]);
    expect(normalizeWaterfall([]).total).toBe(0);
    expect(waterfallDomain([])).toEqual({ min: 0, max: 1 });
  });
});

describe("waterfall geometry", () => {
  it("draws one bar per item with a finite rectangle", () => {
    const geometry = waterfallGeometry(
      [
        { label: "Revenue", value: 100 },
        { label: "Cost", value: -40 },
        { label: "Total", value: 0, type: "total" },
      ],
      { width: 640, height: 320 },
    );

    expect(geometry.bars).toHaveLength(3);
    expect(geometry.connectors).toHaveLength(2);
    for (const bar of geometry.bars) {
      assertFiniteBar(bar);
      expect(bar.width).toBeGreaterThan(0);
      expect(bar.height).toBeGreaterThanOrEqual(1);
    }
    expect(geometry.baseline).toBeGreaterThanOrEqual(geometry.plot.y);
    expect(geometry.baseline).toBeLessThanOrEqual(geometry.plot.y + geometry.plot.height);
    expect(geometry.ticks.length).toBeGreaterThan(0);
  });

  it("joins consecutive bars at the running total", () => {
    const geometry = waterfallGeometry(
      [
        { label: "Revenue", value: 100 },
        { label: "Cost", value: -40 },
        { label: "More cost", value: -80 },
      ],
      { width: 640, height: 320 },
    );
    const [first, second, third] = geometry.bars;
    const [connectorA, connectorB] = geometry.connectors;

    expect(connectorA?.x1).toBeCloseTo((first?.x ?? 0) + (first?.width ?? 0));
    expect(connectorA?.x2).toBeCloseTo(second?.x ?? 0);
    expect(connectorA?.y).toBeCloseTo(first?.y ?? 0);
    expect(connectorB?.y).toBeCloseTo((second?.y ?? 0) + (second?.height ?? 0));
    expect(third?.end).toBe(-20);
  });

  it("keeps the baseline inside the plot for a negative total", () => {
    const geometry = waterfallGeometry(
      [
        { label: "Loss", value: -50 },
        { label: "More loss", value: -50 },
      ],
      { width: 640, height: 320 },
    );

    expect(geometry.domain).toEqual({ min: -100, max: 0 });
    expect(geometry.baseline).toBeCloseTo(geometry.plot.y);
    expect(geometry.bars[1]?.end).toBe(-100);
    expect(geometry.bars[1]?.y ?? 0).toBeGreaterThanOrEqual(geometry.plot.y);
  });

  it("mirrors the bar order and connectors in RTL", () => {
    const items = [
      { label: "A", value: 40 },
      { label: "B", value: 20 },
      { label: "C", value: -10 },
    ];
    const ltr = waterfallGeometry(items, { width: 640, height: 320 });
    const rtl = waterfallGeometry(items, { width: 640, height: 320, rtl: true });

    expect(ltr.rtl).toBe(false);
    expect(ltr.bars[0]?.x ?? 0).toBeLessThan(ltr.bars[1]?.x ?? 0);
    expect(rtl.rtl).toBe(true);
    expect(rtl.bars[0]?.x ?? 0).toBeGreaterThan(rtl.bars[1]?.x ?? 0);
    expect(rtl.connectors[0]?.x1).toBeCloseTo(rtl.bars[0]?.x ?? 0);
    expect(rtl.connectors[0]?.x2).toBeCloseTo((rtl.bars[1]?.x ?? 0) + (rtl.bars[1]?.width ?? 0));
  });

  it("keeps a zero change visible", () => {
    const geometry = waterfallGeometry([{ label: "Zero", value: 0 }], {
      width: 640,
      height: 320,
    });
    expect(geometry.bars[0]?.height).toBeGreaterThanOrEqual(1);
    expect(geometry.bars[0]?.start).toBe(0);
    expect(geometry.bars[0]?.end).toBe(0);
  });

  it("returns an empty frame for empty or invalid input", () => {
    const geometry = waterfallGeometry(undefined, { width: Number.NaN, height: Number.NaN });
    expect(geometry.bars).toEqual([]);
    expect(geometry.connectors).toEqual([]);
    expect(geometry.width).toBe(640);
    expect(geometry.height).toBe(320);
    expect(Number.isFinite(geometry.baseline)).toBe(true);
  });

  it("handles 10000 items without spread arguments", () => {
    const items: { label: string; value: number }[] = [];
    for (let index = 0; index < 10000; index += 1) {
      items.push({ label: `Item ${index + 1}`, value: index % 3 === 0 ? -1 : 2 });
    }
    const geometry = waterfallGeometry(items, { width: 640, height: 320 });

    expect(geometry.bars).toHaveLength(10000);
    expect(geometry.connectors).toHaveLength(9999);
    const last = geometry.bars[geometry.bars.length - 1];
    expect(last?.index).toBe(9999);
    expect(Number.isFinite(last?.end ?? Number.NaN)).toBe(true);
    assertFiniteBar(last ?? { x: 0, y: 0, width: 0, height: 0 });
  });
});

describe("waterfall table", () => {
  it("carries the type, the signed value and the running total", () => {
    const table = waterfallTable(
      [
        { label: "Revenue", value: 100 },
        { label: "Cost", value: -40 },
        { label: "Total", value: 0, type: "total" },
      ],
      { formatValue: (value) => String(value) },
    );

    expect(table.columns).toEqual(["Item", "Type", "Value", "Running total"]);
    expect(table.rows).toEqual([
      ["Revenue", "Increase", "+100", "100"],
      ["Cost", "Decrease", "-40", "60"],
      ["Total", "Total", "60", "60"],
    ]);
    expect(table.caption).toBe("Waterfall");
  });

  it("states the 200 row cap", () => {
    const table = waterfallTable(finiteItems(250));
    expect(table.rows).toHaveLength(200);
    expect(table.caption).toContain("Showing the first 200 of 250 items");
  });

  it("copes with an empty waterfall", () => {
    const table = waterfallTable(undefined, { emptyText: "Nothing here" });
    expect(table.rows).toEqual([]);
    expect(table.caption).toBe("Waterfall. Nothing here");
  });
});

describe("waterfall summary", () => {
  it("summarises the type mix, final total and range", () => {
    const summary = waterfallSummary(
      [
        { label: "Revenue", value: 100 },
        { label: "Cost", value: -40 },
        { label: "Total", value: 0, type: "total" },
      ],
      { title: "Profit", formatValue: (value) => String(value) },
    );

    expect(summary).toContain("Profit");
    expect(summary).toContain("3 items");
    expect(summary).toContain("1 increases, 1 decreases, 1 totals");
    expect(summary).toContain("Final total 60");
    expect(summary).toContain("Range 0 to 100");
  });

  it("uses the empty text when there are no items", () => {
    expect(waterfallSummary([], { title: "Profit", emptyText: "No data" })).toBe("Profit. No data");
  });
});

describe("waterfall manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(waterfallChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["bar-select", "onBarSelect"],
    ]);

    const properties = AngaWaterfallChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      waterfallChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of waterfallChartManifest.props as ReadonlyArray<{
      name: string;
      type: string;
      attribute?: string | false;
      reflect?: boolean;
    }>) {
      const lit = properties[prop.name];
      expect(lit, prop.name).toBeTruthy();
      if (!lit) continue;
      const litAttribute = lit.attribute === false ? false : (lit.attribute ?? true);
      const manifestAttribute = prop.attribute === false ? false : (prop.attribute ?? true);
      expect(litAttribute, `${prop.name} attribute`).toBe(manifestAttribute);
      expect(Boolean(lit.reflect), `${prop.name} reflect`).toBe(Boolean(prop.reflect));
      const type = (lit.type as { name?: string } | undefined)?.name?.toLowerCase();
      if (type) {
        expect(type, `${prop.name} type`).toBe(prop.type === "array" ? "array" : prop.type);
      }
    }
  });

  it("documents every token the element reads", () => {
    const styles = AngaWaterfallChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of waterfallChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
