import { describe, expect, it } from "vite-plus/test";
import {
  RADAR_MAX_AXES,
  RADAR_MAX_SERIES,
  normalizeRadar,
  radarDomain,
  radarGeometry,
  radarPointSummary,
  radarTable,
  radarTicks,
} from "../../../src/web/chart/core/radar.ts";
import { AngaRadarChart } from "../../../src/web/radar-chart/element.ts";
import { radarChartManifest } from "../../../src/web/radar-chart/manifest.ts";

const axes3 = ["Speed", "Quality", "Reach"];
const axes4 = ["Speed", "Quality", "Reach", "Support"];

function geometry(axes: string[], data: (number | null)[]) {
  return radarGeometry(axes, [{ id: "s", name: "Series", data }], {
    width: 640,
    height: 280,
    min: 0,
    max: 0,
  });
}

describe("radar axis layout", () => {
  it("starts at the top and runs clockwise for three axes", () => {
    const frame = geometry(axes3, [1, 2, 3]);

    expect(frame.axes).toHaveLength(3);
    expect(frame.center).toEqual({ x: 320, y: 140 });
    expect(frame.axes[0].angle).toBeCloseTo(-Math.PI / 2, 1);
    expect(frame.axes[0].point.x).toBeCloseTo(320, 1);
    expect(frame.axes[0].point.y).toBeLessThan(frame.center.y);

    expect(frame.axes[1].point.x).toBeGreaterThan(frame.center.x);
    expect(frame.axes[1].point.y).toBeGreaterThan(frame.center.y);
    expect(frame.axes[2].point.x).toBeLessThan(frame.center.x);
    expect(frame.axes[2].point.y).toBeGreaterThan(frame.center.y);
  });

  it("places four axes at the top, right, bottom and left", () => {
    const frame = geometry(axes4, [1, 2, 3, 4]);

    expect(frame.axes).toHaveLength(4);
    expect(frame.axes[0].point.x).toBeCloseTo(frame.center.x, 1);
    expect(frame.axes[0].point.y).toBeLessThan(frame.center.y);
    expect(frame.axes[1].point.x).toBeGreaterThan(frame.center.x);
    expect(frame.axes[1].point.y).toBeCloseTo(frame.center.y, 1);
    expect(frame.axes[2].point.x).toBeCloseTo(frame.center.x, 1);
    expect(frame.axes[2].point.y).toBeGreaterThan(frame.center.y);
    expect(frame.axes[3].point.x).toBeLessThan(frame.center.x);
    expect(frame.axes[3].point.y).toBeCloseTo(frame.center.y, 1);
  });

  it("keeps twelve axes evenly spaced", () => {
    const axes = Array.from({ length: 12 }, (_, index) => `Axis ${index + 1}`);
    const frame = geometry(
      axes,
      axes.map((_, index) => index + 1),
    );

    expect(frame.axes).toHaveLength(12);
    expect(frame.axes[0].angle).toBeCloseTo(-Math.PI / 2, 1);
    expect(frame.axes[3].angle).toBeCloseTo(0, 1);
    expect(frame.axes[6].angle).toBeCloseTo(Math.PI / 2, 1);
    expect(frame.axes[9].angle).toBeCloseTo(Math.PI, 1);
  });

  it("anchors side labels to start and end", () => {
    const frame = geometry(axes3, [1, 2, 3]);
    expect(frame.axes[0].anchor).toBe("middle");
    expect(frame.axes[1].anchor).toBe("start");
    expect(frame.axes[2].anchor).toBe("end");
  });
});

describe("radar domain", () => {
  it("starts at zero and takes the maximum from the data", () => {
    expect(radarDomain([{ data: [1, 2, 3] }])).toEqual({ min: 0, max: 3 });
    expect(radarDomain([{ data: [1, null, 2] }])).toEqual({ min: 0, max: 2 });
  });

  it("keeps the default minimum at zero and clamps negative data", () => {
    expect(radarDomain([{ data: [-5, 2] }])).toEqual({ min: 0, max: 2 });
    expect(radarDomain([{ data: [-5, 2] }], -10, 0)).toEqual({ min: -10, max: 2 });
  });

  it("honours an explicit minimum and maximum", () => {
    expect(radarDomain([{ data: [1, 10] }], 0, 5)).toEqual({ min: 0, max: 5 });
    expect(radarDomain([{ data: [1, 10] }], 5, 0)).toEqual({ min: 5, max: 10 });
  });

  it("reads empty and non-finite input as a finite unit domain", () => {
    expect(radarDomain([])).toEqual({ min: 0, max: 1 });
    expect(radarDomain([{ data: [Number.NaN, Number.POSITIVE_INFINITY] }])).toEqual({
      min: 0,
      max: 1,
    });
  });

  it("returns evenly spaced ring values that end at the maximum", () => {
    expect(radarTicks({ min: 0, max: 100 }, 4)).toEqual([25, 50, 75, 100]);
    expect(radarTicks({ min: 5, max: 5 }, 4)).toEqual([5]);
  });
});

describe("radar normalization", () => {
  it("drops series without a finite value and keeps gaps", () => {
    const model = normalizeRadar(axes3, [
      { id: "a", name: "Alpha", data: [1, null, 3] },
      { id: "b", name: "Empty", data: [null, Number.NaN, Number.POSITIVE_INFINITY] },
    ]);

    expect(model.series).toHaveLength(1);
    expect(model.series[0]).toMatchObject({
      id: "a",
      name: "Alpha",
      data: [1, null, 3],
    });
  });

  it("caps axes at 24 and series at 12", () => {
    const axes = Array.from({ length: 30 }, (_, index) => `A${index + 1}`);
    const series = Array.from({ length: 15 }, (_, index) => ({
      id: `s${index + 1}`,
      data: axes.map((_, axis) => axis + index + 1),
    }));
    const model = normalizeRadar(axes, series);

    expect(RADAR_MAX_AXES).toBe(24);
    expect(RADAR_MAX_SERIES).toBe(12);
    expect(model.axes).toHaveLength(24);
    expect(model.series).toHaveLength(12);
  });

  it("keeps hidden series out of the domain but clamps them", () => {
    const model = normalizeRadar(axes3, [
      { id: "visible", name: "Visible", data: [1, 2, 3] },
      { id: "hidden", name: "Hidden", data: [100, 100, 100], hidden: true },
    ]);

    expect(model.domain).toEqual({ min: 0, max: 3 });
    expect(model.series[1].data).toEqual([3, 3, 3]);
  });

  it("clamps values into the domain", () => {
    const model = normalizeRadar(axes3, [{ data: [-10, 5, 100] }], { min: 0, max: 10 });
    expect(model.series[0].data).toEqual([0, 5, 10]);
  });

  it("returns an empty model below three axes", () => {
    const model = normalizeRadar(["A", "B"], [{ data: [1, 2] }]);
    expect(model.axes).toEqual([]);
    expect(model.series).toEqual([]);
  });
});

describe("radar geometry", () => {
  it("keeps null gaps as null points and splits segments", () => {
    const frame = radarGeometry(axes3, [{ data: [1, null, 3] }], { min: 0, max: 3 });

    expect(frame.series[0].points[1]).toBeNull();
    expect(frame.series[0].segments).toHaveLength(2);
  });

  it("places clamped values at the centre and the outer ring", () => {
    const frame = radarGeometry(axes3, [{ data: [-5, 50, 2] }], {
      min: 0,
      max: 10,
    });
    const points = frame.series[0].points;

    expect(points[0]).toEqual(frame.center);
    const dx = (points[1]?.x ?? 0) - frame.center.x;
    const dy = (points[1]?.y ?? 0) - frame.center.y;
    expect(Math.sqrt(dx * dx + dy * dy)).toBeCloseTo(frame.radius, 1);
  });

  it("keeps every coordinate finite and inside the view box", () => {
    const frame = radarGeometry(axes4, [{ data: [1, 2, 3, 4] }], {
      width: 640,
      height: 280,
    });
    const points = [
      ...frame.axes.flatMap((axis) => [axis.point, axis.labelPoint]),
      ...frame.rings.flatMap((ring) => ring.points),
      ...frame.series.flatMap((item) => item.points.filter((point) => point !== null)),
    ];

    expect(frame.radius).toBeGreaterThan(0);
    for (const point of points) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(640);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(280);
    }
  });

  it("mirrors x only and swaps label anchors in RTL", () => {
    const ltr = radarGeometry(axes4, [{ data: [1, 2, 3, 4] }], {
      width: 640,
      height: 280,
    });
    const rtl = radarGeometry(axes4, [{ data: [1, 2, 3, 4] }], {
      width: 640,
      height: 280,
      rtl: true,
    });

    for (let index = 0; index < ltr.axes.length; index += 1) {
      const left = ltr.axes[index];
      const right = rtl.axes[index];
      expect(right.point.x).toBeCloseTo(640 - left.point.x, 1);
      expect(right.point.y).toBeCloseTo(left.point.y, 1);
      expect(right.labelPoint.x).toBeCloseTo(640 - left.labelPoint.x, 1);
    }

    expect(ltr.axes[1].anchor).toBe("start");
    expect(rtl.axes[1].anchor).toBe("end");
    expect(ltr.axes[3].anchor).toBe("end");
    expect(rtl.axes[3].anchor).toBe("start");
    expect(ltr.axes[0].anchor).toBe("middle");
    expect(rtl.axes[0].anchor).toBe("middle");
  });

  it("handles 24 axes and 12 series without NaN", () => {
    const axes = Array.from({ length: 24 }, (_, index) => `Axis ${index + 1}`);
    const series = Array.from({ length: 12 }, (_, index) => ({
      id: `s${index + 1}`,
      data: axes.map((_, axis) => axis + index),
    }));
    const frame = radarGeometry(axes, series, { width: 640, height: 280 });

    expect(frame.axes).toHaveLength(24);
    expect(frame.series).toHaveLength(12);
    for (const item of frame.series) {
      for (const point of item.points) {
        if (!point) continue;
        expect(Number.isFinite(point.x)).toBe(true);
        expect(Number.isFinite(point.y)).toBe(true);
      }
    }
  });

  it("returns a finite empty frame below three axes", () => {
    const frame = radarGeometry(["A", "B"], [{ data: [1, 2] }]);

    expect(frame.axes).toEqual([]);
    expect(frame.series).toEqual([]);
    expect(frame.rings).toEqual([]);
    expect(Number.isFinite(frame.radius)).toBe(true);
  });
});

describe("radar table", () => {
  it("uses axis rows and series columns", () => {
    const model = normalizeRadar(axes3, [
      { id: "one", name: "One", data: [1, null, 3] },
      { id: "two", name: "Two", data: [4, 5, 6] },
    ]);
    const table = radarTable(model.axes, model.series, {
      caption: "Radar",
      formatValue: (value) => String(value),
      emptyText: "No data",
    });

    expect(table.columns).toEqual(["Axis", "One", "Two"]);
    expect(table.rows).toEqual([
      ["Speed", "1", "4"],
      ["Quality", "No data", "5"],
      ["Reach", "3", "6"],
    ]);
    expect(table.caption).toBe("Radar");
  });

  it("caps the body at 24 rows and states the cap", () => {
    const axes = Array.from({ length: 30 }, (_, index) => `A${index + 1}`);
    const table = radarTable(axes, [{ name: "Only", data: axes.map((_, index) => index) }], {
      caption: "Radar",
    });

    expect(table.rows).toHaveLength(24);
    expect(table.caption).toBe("Radar. Showing the first 24 of 30 axes.");
  });
});

describe("radar summary", () => {
  it("joins the axis, series, value and position", () => {
    expect(
      radarPointSummary("Speed", "Current", 42, {
        formatValue: (value) => String(value),
        index: 0,
        count: 3,
      }),
    ).toBe("Speed. Current. 42. Axis 1 of 3.");
  });

  it("reads a missing value as No data", () => {
    expect(radarPointSummary("Speed", "Current", null, { emptyText: "No data" })).toBe(
      "Speed. Current. No data.",
    );
  });
});

describe("radar manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(radarChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["series-toggle", "onSeriesToggle"],
      ["point-select", "onPointSelect"],
    ]);

    const properties = AngaRadarChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      radarChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of radarChartManifest.props as ReadonlyArray<{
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
    const styles = AngaRadarChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of radarChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
