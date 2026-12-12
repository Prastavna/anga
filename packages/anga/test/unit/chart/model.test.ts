import { describe, expect, it } from "vite-plus/test";
import { buildChartModel, type ChartModelInput } from "../../../src/web/chart/model.ts";

function model(overrides: Partial<ChartModelInput> = {}) {
  return buildChartModel({
    type: "line",
    values: [1, 4, 2],
    labels: ["Mon", "Tue", "Wed"],
    series: undefined,
    hidden: new Map<string, boolean>(),
    tone: "accent",
    min: 0,
    max: 0,
    width: 640,
    height: 160,
    rtl: false,
    ...overrides,
  });
}

describe("chart model", () => {
  it("keeps null gaps in place so labels stay aligned", () => {
    const built = model({ values: [1, null, 3], labels: ["a", "b", "c"] });
    expect(built.length).toBe(3);
    expect(built.series[0].data).toEqual([1, null, 3]);
    expect(built.lines[0].points[1]).toBeNull();
    expect(built.lines[0].path.match(/M/g)).toHaveLength(2);
    expect(built.xCenters).toHaveLength(3);
    expect(built.xTicks.map((tick) => tick.index)).toEqual([0, 1, 2]);
  });

  it("lets series win over values", () => {
    const built = model({
      values: [9, 9, 9],
      series: [
        { id: "cost", name: "Cost", data: [1, 2, 3] },
        { id: "sales", name: "Sales", data: [3, 2, 1] },
      ],
    });
    expect(built.series.map((item) => item.id)).toEqual(["cost", "sales"]);
    expect(built.series[0].data).toEqual([1, 2, 3]);
    expect(built.lines).toHaveLength(2);
  });

  it("applies legend hidden overrides without mutating the source", () => {
    const series = [
      { id: "a", name: "A", data: [1, 2, 3] },
      { id: "b", name: "B", data: [10, 20, 30] },
    ];
    const built = model({
      series,
      hidden: new Map([["b", true]]),
      min: 0,
      max: 0,
    });
    expect(built.visible.map((item) => item.id)).toEqual(["a"]);
    expect(built.domain[1]).toBeGreaterThan(3);
    expect(built.domain[1]).toBeLessThan(4);
    expect(series[1].data).toEqual([10, 20, 30]);
  });

  it("includes zero for bars and keeps negative bars below the baseline", () => {
    const built = model({ type: "bar", values: [4, -2, 6], labels: ["a", "b", "c"] });
    expect(built.domain[0]).toBeLessThan(0);
    expect(built.domain[1]).toBeGreaterThan(0);
    expect(built.baselineY).toBeGreaterThan(built.plot.y);
    expect(built.bars).toHaveLength(3);
    expect(built.xCenters).toHaveLength(3);

    const [positive, negative, higher] = built.bars;
    expect(positive.base).toBe(0);
    expect(positive.top).toBe(4);
    expect(positive.y).toBeLessThan(built.baselineY);
    expect(positive.y + positive.height).toBeCloseTo(built.baselineY);
    expect(negative.top).toBe(-2);
    expect(negative.y).toBeCloseTo(built.baselineY);
    expect(negative.height).toBeGreaterThan(0);
    expect(higher.y).toBeLessThan(positive.y);
  });

  it("stacks positive and negative bars separately", () => {
    const built = model({
      type: "stacked-bar",
      values: [],
      labels: ["up", "down"],
      series: [
        { id: "a", data: [2, -1], stack: "s" },
        { id: "b", data: [3, -4], stack: "s" },
      ],
    });

    const positive = built.bars.filter((bar) => bar.index === 0);
    expect(positive.map((bar) => [bar.base, bar.top])).toEqual([
      [0, 2],
      [2, 5],
    ]);
    const negative = built.bars.filter((bar) => bar.index === 1);
    expect(negative.map((bar) => [bar.base, bar.top])).toEqual([
      [0, -1],
      [-1, -5],
    ]);
    expect(positive.every((bar) => bar.y + bar.height <= built.baselineY + 0.01)).toBe(true);
    expect(negative.every((bar) => bar.y >= built.baselineY - 0.01)).toBe(true);
  });

  it("aligns grouped bars inside one band without overlap", () => {
    const built = model({
      type: "grouped-bar",
      values: [],
      labels: ["x", "y"],
      series: [
        { id: "a", data: [1, 2] },
        { id: "b", data: [3, 4] },
      ],
    });
    const first = built.bars.filter((bar) => bar.index === 0);
    expect(first).toHaveLength(2);
    const [left, right] = first;
    expect(left.width).toBeCloseTo(right.width);
    expect(Math.abs(left.x - right.x)).toBeGreaterThanOrEqual(left.width - 0.01);
    expect(Math.min(left.x, right.x)).toBeGreaterThanOrEqual(built.plot.x - 0.01);
    expect(Math.max(left.x + left.width, right.x + right.width)).toBeLessThanOrEqual(
      built.plot.x + built.plot.width + 0.01,
    );
  });

  it("groups bars side by side and stacks bars in one slot", () => {
    const series = [
      { id: "a", name: "A", data: [1, 2] },
      { id: "b", name: "B", data: [3, 4] },
    ];
    const grouped = model({ type: "grouped-bar", series, labels: ["x", "y"], values: [] });
    expect(grouped.bars).toHaveLength(4);
    const first = grouped.bars.filter((bar) => bar.index === 0);
    expect(first).toHaveLength(2);
    expect(first[0].seriesIndex).not.toBe(first[1].seriesIndex);

    const stacked = model({ type: "stacked-bar", series, labels: ["x", "y"], values: [] });
    expect(stacked.bars).toHaveLength(4);
    expect(stacked.bars.filter((bar) => bar.index === 0)).toHaveLength(2);
  });

  it("draws area fills down to the zero baseline", () => {
    const built = model({ type: "area", values: [2, 4, 3] });
    expect(built.lines[0].area).toContain("Z");
    expect(built.domain[0]).toBe(0);
    expect(built.baselineY).toBe(built.plot.y + built.plot.height);
  });

  it("mirrors x positions in right-to-left mode", () => {
    const ltr = model();
    const rtl = model({ rtl: true });
    expect(ltr.xCenters[0]).toBeLessThan(ltr.xCenters[2]);
    expect(rtl.xCenters[0]).toBeGreaterThan(rtl.xCenters[2]);
    expect(rtl.xTicks[0].x).toBeGreaterThan(rtl.xTicks.at(-1)!.x);
  });

  it("strides long x labels and hides axes for a sparkline", () => {
    const labels = ["January 2026", "February 2026", "March 2026", "April 2026"];
    const built = model({ labels, values: [1, 2, 3, 4], width: 120 });
    expect(built.xTicks.length).toBeLessThan(labels.length);

    const spark = model({ type: "sparkline", values: [1, 2, 3] });
    expect(spark.yTicks).toHaveLength(0);
    expect(spark.xTicks).toHaveLength(0);
    expect(spark.baselineY).toBeGreaterThan(0);
  });

  it("finds the nearest index from a pixel", () => {
    const built = model();
    expect(built.nearestIndex(built.xCenters[0])).toBe(0);
    expect(built.nearestIndex(built.xCenters[2])).toBe(2);
    expect(built.nearestIndex(-100)).toBe(0);
    expect(built.nearestIndex(10_000)).toBe(2);
  });

  it("places a single value in the middle of the plot", () => {
    const built = model({ values: [5], labels: ["only"] });
    expect(built.length).toBe(1);
    expect(built.xCenters).toHaveLength(1);
    expect(built.xCenters[0]).toBeCloseTo(built.plot.x + built.plot.width / 2);
    expect(built.lines[0].points).toHaveLength(1);
    expect(built.lines[0].path.startsWith("M")).toBe(true);
    expect(Number.isFinite(built.domain[0])).toBe(true);
    expect(Number.isFinite(built.domain[1])).toBe(true);
  });

  it("expands all-equal values instead of collapsing the scale", () => {
    const line = model({ values: [5, 5, 5] });
    expect(line.domain[1]).toBeGreaterThan(line.domain[0]);
    for (const point of line.lines[0].points) {
      expect(Number.isFinite(point?.y)).toBe(true);
    }

    const bar = model({ type: "bar", values: [5, 5, 5] });
    expect(bar.domain[0]).toBe(0);
    expect(bar.domain[1]).toBe(5);
    expect(bar.bars).toHaveLength(3);
    expect(bar.bars.every((mark) => mark.height > 0)).toBe(true);
  });

  it("reports an empty model for empty or all-null data", () => {
    const empty = model({ values: [], labels: [] });
    expect(empty.isEmpty).toBe(true);
    expect(empty.hasData).toBe(false);
    expect(empty.xCenters).toHaveLength(0);
    expect(empty.lines).toHaveLength(0);
    expect(empty.bars).toHaveLength(0);
    expect(empty.nearestIndex(10)).toBeNull();

    const gaps = model({ values: [null, null], labels: ["a", "b"] });
    expect(gaps.isEmpty).toBe(true);
    expect(gaps.hasData).toBe(false);
    expect(gaps.bars).toHaveLength(0);
  });

  it("decimates long line and area series but never bars", () => {
    const values = Array.from({ length: 100 }, (_, index) => index + 1);
    const labels = values.map(String);
    const line = model({ values, labels, maxPoints: 20 });
    const mark = line.lines[0];
    expect(mark.decimated).toBe(true);
    expect(mark.points.length).toBeLessThan(100);
    expect(mark.points.length).toBeGreaterThan(2);
    expect(mark.points[0]).not.toBeNull();
    expect(mark.points.at(-1)).not.toBeNull();
    expect(mark.points.at(-1)!.x).toBeCloseTo(line.xCenters[99]);
    expect(line.labels).toHaveLength(100);

    const area = model({ type: "area", values, labels, maxPoints: 20 });
    expect(area.lines[0].decimated).toBe(true);
    expect(area.lines[0].area).toContain("Z");

    const bars = model({ type: "bar", values, labels, maxPoints: 20 });
    expect(bars.bars).toHaveLength(100);
    expect(bars.lines).toHaveLength(0);

    const unlimited = model({ values, labels, maxPoints: 0 });
    expect(unlimited.lines[0].decimated).toBe(false);
    expect(unlimited.lines[0].points).toHaveLength(100);
  });

  it("honours a right axis for a line series", () => {
    const built = model({
      values: [],
      labels: ["a", "b"],
      series: [{ id: "a", data: [1, 2], axis: "right" }],
    });
    expect(built.series[0].axis).toBe("right");
    expect(built.hasRightAxis).toBe(true);
    expect(built.rightDomain).not.toBeNull();
    expect(built.rightTicks.length).toBeGreaterThan(0);
  });

  it("handles a series above the engine spread limit", () => {
    const values = Array.from({ length: 150_000 }, (_, index) => Math.sin(index / 10));
    const built = model({ values, labels: [], maxPoints: 500 });
    expect(Number.isFinite(built.domain[0])).toBe(true);
    expect(Number.isFinite(built.domain[1])).toBe(true);
    expect(built.lines[0].decimated).toBe(true);
    expect(built.lines[0].points.length).toBeLessThan(1000);
  });

  it("stacks stacked-area bands and paints the largest band first", () => {
    const built = model({
      type: "stacked-area",
      values: [],
      labels: ["a", "b"],
      series: [
        { id: "small", data: [1, 2] },
        { id: "large", data: [10, 20] },
      ],
    });

    expect(built.series.every((item) => item.type === "area" && item.stack !== null)).toBe(true);
    expect(built.lines).toHaveLength(2);
    expect(built.lines[0].id).toBe("large");
    expect(built.lines[1].id).toBe("small");
    for (const mark of built.lines) {
      expect(mark.area).toContain("Z");
      expect(mark.area!.match(/M/g)).toHaveLength(1);
    }

    const large = built.lines[0];
    const small = built.lines[1];
    expect(large.points[1]?.y).toBeLessThan(small.points[1]!.y);
    expect(small.points[1]?.y).toBeCloseTo(built.yForValue(2));
    expect(built.domain[1]).toBeGreaterThanOrEqual(22);
  });

  it("keeps null gaps in stacked-area bands", () => {
    const built = model({
      type: "stacked-area",
      values: [],
      labels: ["a", "b", "c"],
      series: [
        { id: "a", data: [1, null, 2] },
        { id: "b", data: [1, 1, 1] },
      ],
    });

    const mark = built.lines.find((item) => item.id === "a");
    expect(mark?.area?.match(/M/g)).toHaveLength(2);
    expect(mark?.points[1]).toBeNull();
    expect(built.lines.find((item) => item.id === "b")?.area?.match(/M/g)).toHaveLength(1);
  });

  it("selects the step path for line and area series", () => {
    const line = model({
      values: [],
      labels: ["a", "b"],
      series: [{ id: "s", data: [1, 2], curve: "step" }],
    });
    expect(line.series[0].curve).toBe("step");
    expect(line.lines[0].curve).toBe("step");
    expect(line.lines[0].path).toContain("H");
    expect(line.lines[0].path).not.toContain("L");

    const area = model({
      type: "area",
      values: [],
      labels: ["a", "b"],
      series: [{ id: "s", data: [1, 2], curve: "step" }],
    });
    expect(area.lines[0].area).toContain("H");
    expect(area.lines[0].area).toContain("Z");
  });

  it("normalises an unknown curve to linear", () => {
    const built = model({
      values: [],
      labels: ["a"],
      series: [
        { id: "default", data: [1] },
        { id: "bad", data: [1], curve: "smooth" as never },
      ],
    });
    expect(built.series.map((item) => item.curve)).toEqual(["linear", "linear"]);
    expect(built.lines[0].path).not.toContain("H");
  });

  it("keeps right-axis values out of the left domain", () => {
    const built = model({
      values: [],
      labels: ["a", "b"],
      series: [
        { id: "left", data: [1, 2] },
        { id: "right", data: [100, 200], axis: "right" },
      ],
    });
    expect(built.domain[1]).toBeLessThan(100);
    expect(built.rightDomain?.[1]).toBeGreaterThanOrEqual(200);
    expect(built.rightTicks.length).toBe(built.yTicks.length);
  });
});
