import { describe, expect, it } from "vite-plus/test";
import { buildChartModel, type ChartModelInput } from "../../../src/web/chart/model.ts";
import type { ChartSeries } from "../../../src/web/chart/core/types.ts";

function model(overrides: Partial<ChartModelInput> = {}) {
  return buildChartModel({
    type: "line",
    values: [],
    labels: ["Mon", "Tue", "Wed"],
    series: undefined,
    hidden: new Map<string, boolean>(),
    tone: "accent",
    min: 0,
    max: 0,
    width: 640,
    height: 200,
    rtl: false,
    ...overrides,
  });
}

function axes(series: ChartSeries[]): Partial<ChartModelInput> {
  return { series, labels: ["Mon", "Tue", "Wed"] };
}

describe("chart axes", () => {
  it("builds the right domain from right series only", () => {
    const built = model(
      axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [100, 200, 300], axis: "right" },
      ]),
    );

    expect(built.series[1].axis).toBe("right");
    expect(built.hasRightAxis).toBe(true);
    expect(built.rightDomain).not.toBeNull();
    expect(built.rightDomain![0]).toBeLessThanOrEqual(100);
    expect(built.rightDomain![1]).toBeGreaterThanOrEqual(300);
    expect(built.domain[1]).toBeLessThan(100);
    expect(built.yForAxis("right", 200)).toBeLessThan(built.yForAxis("right", 100));
    expect(built.yForAxis("left", 1)).toBeGreaterThan(built.yForAxis("left", 3));
  });

  it("excludes a hidden right series from both domains and the gutter", () => {
    const built = model({
      ...axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [100, 200, 300], axis: "right" },
      ]),
      hidden: new Map([["right", true]]),
    });

    expect(built.visible.map((item) => item.id)).toEqual(["left"]);
    expect(built.hasRightAxis).toBe(false);
    expect(built.rightDomain).toBeNull();
    expect(built.rightTicks).toHaveLength(0);
    expect(built.domain[1]).toBeLessThan(10);
  });

  it("applies min and max to the left axis only", () => {
    const built = model({
      ...axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [100, 200, 300], axis: "right" },
      ]),
      min: 10,
      max: 20,
    });

    expect(built.domain).toEqual([10, 20]);
    expect(built.rightDomain![0]).toBeLessThanOrEqual(100);
    expect(built.rightDomain![1]).toBeGreaterThanOrEqual(300);
  });

  it("honours rightMin and rightMax", () => {
    const built = model({
      ...axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [100, 200, 300], axis: "right" },
      ]),
      rightMin: 50,
      rightMax: 400,
    });

    expect(built.rightDomain).toEqual([50, 400]);
    expect(built.yForAxis("right", 50)).toBeCloseTo(built.plot.y + built.plot.height);
    expect(built.yForAxis("right", 400)).toBeCloseTo(built.plot.y);
  });

  it("renders no right gutter when no right series exists", () => {
    const built = model({ values: [1, 4, 2] });

    expect(built.hasRightAxis).toBe(false);
    expect(built.rightDomain).toBeNull();
    expect(built.rightTicks).toHaveLength(0);
    expect(built.rightBaselineY).toBeNull();
    expect(built.hasLeftAxis).toBe(true);
  });

  it("normalises a right bar series to the left scale", () => {
    const built = model(
      axes([
        { id: "bar", data: [1, 2, 3], type: "bar", axis: "right" },
        { id: "line", data: [100, 200, 300], type: "line", axis: "right" },
      ]),
    );

    expect(built.series[0].axis).toBe("left");
    expect(built.series[1].axis).toBe("right");
    expect(built.bars).toHaveLength(3);
    expect(built.bars.every((bar) => bar.y >= built.plot.y)).toBe(true);
    expect(built.domain[1]).toBeGreaterThanOrEqual(3);
  });

  it("mirrors the x positions in RTL for both axes", () => {
    const ltr = model(
      axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [10, 20, 30], axis: "right" },
      ]),
    );
    const rtl = model({
      ...axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [10, 20, 30], axis: "right" },
      ]),
      rtl: true,
    });

    expect(ltr.xCenters[0]).toBeLessThan(ltr.xCenters[2]);
    expect(rtl.xCenters[0]).toBeGreaterThan(rtl.xCenters[2]);
    expect(rtl.rightDomain).toEqual(ltr.rightDomain);
    expect(rtl.rtl).toBe(true);
  });

  it("aligns right ticks with left tick rows", () => {
    const built = model(
      axes([
        { id: "left", data: [1, 2, 3] },
        { id: "right", data: [100, 200, 300], axis: "right" },
      ]),
    );

    expect(built.yTicks.length).toBeGreaterThan(1);
    expect(built.rightTicks.map((tick) => tick.y)).toEqual(built.yTicks.map((tick) => tick.y));
    const values = built.rightTicks.map((tick) => tick.value);
    const step = values[1] - values[0];
    expect(step).toBeGreaterThan(0);
    for (const [index, value] of values.entries()) {
      expect(value).toBeCloseTo(values[0] + index * step, 4);
    }
  });

  it("keeps all right-axis geometry finite", () => {
    const built = model(
      axes([
        { id: "left", data: [1, null, 3] },
        { id: "right", data: [10, 20, 30], axis: "right" },
      ]),
    );

    for (const mark of built.lines) {
      for (const point of mark.points) {
        if (point === null) continue;
        expect(Number.isFinite(point.x)).toBe(true);
        expect(Number.isFinite(point.y)).toBe(true);
      }
      expect(mark.path.length).toBeGreaterThan(0);
    }
    for (const tick of built.rightTicks) {
      expect(Number.isFinite(tick.value)).toBe(true);
      expect(tick.y).toBeGreaterThanOrEqual(built.plot.y);
      expect(tick.y).toBeLessThanOrEqual(built.plot.y + built.plot.height);
    }
  });
});
