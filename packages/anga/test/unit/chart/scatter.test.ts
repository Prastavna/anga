import { describe, expect, it } from "vite-plus/test";
import {
  AngaScatterChart,
  boxToViewBox,
  fitViewBox,
  normalizeScatterPoints,
  scatterBins,
  scatterGroups,
  scatterTier,
  viewBoxToBox,
} from "../../../src/web/scatter-chart/element.ts";
import { scatterChartManifest } from "../../../src/web/scatter-chart/manifest.ts";
import { scatterChartGroups, scatterChartPoints } from "../../fixtures/scatter-chart.ts";

describe("scatter points", () => {
  it("filters non-finite pairs and keeps a stable index", () => {
    const points = normalizeScatterPoints([
      { id: "a", label: "Alpha", x: 1, y: 2 },
      { id: "b", x: Number.NaN, y: 3 },
      { id: "c", x: 4, y: Number.POSITIVE_INFINITY },
      { id: "d", x: 5, y: 6, group: "G", size: 30 },
    ]);

    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ index: 0, id: "a", label: "Alpha" });
    expect(points[1]).toMatchObject({ index: 1, id: "d", group: "G", size: 30 });
  });

  it("encodes size as area, not radius", () => {
    const points = normalizeScatterPoints(
      [
        { x: 0, y: 0, size: 0 },
        { x: 1, y: 1, size: 25 },
        { x: 2, y: 2, size: 100 },
      ],
      4,
      20,
    );

    expect(points.map((point) => point.radius)).toEqual([4, 12, 20]);
  });

  it("falls back to the minimum radius without sizes", () => {
    const points = normalizeScatterPoints([{ x: 1, y: 2 }], 3, 15);
    expect(points[0].radius).toBe(3);
  });
});

describe("scatter groups", () => {
  it("merges declared groups with discovered groups", () => {
    const points = normalizeScatterPoints(scatterChartPoints);
    const groups = scatterGroups(points, scatterChartGroups);
    expect(groups.map((group) => group.name)).toEqual(["Stable", "Watch"]);

    const withExtra = scatterGroups(points, [{ name: "Stable", tone: "danger" }]);
    expect(withExtra.map((group) => group.name)).toEqual(["Stable", "Watch"]);
    expect(withExtra[0].tone).toBe("danger");
    expect(withExtra[1].tone).toBe("series-2");
  });

  it("ignores empty names and duplicates", () => {
    const points = normalizeScatterPoints([{ x: 0, y: 0, group: "A" }]);
    const groups = scatterGroups(points, [
      { name: " " },
      { name: "A", tone: "gain" },
      { name: "A", tone: "danger" },
    ]);
    expect(groups.map((group) => group.name)).toEqual(["A"]);
    expect(groups[0].tone).toBe("gain");
  });
});

describe("scatter tiers", () => {
  it("uses circles, paths and bins in order", () => {
    expect(scatterTier(160, 2000)).toBe("circles");
    expect(scatterTier(161, 2000)).toBe("path");
    expect(scatterTier(2001, 2000)).toBe("bins");
  });

  it("honours a lower maxPoints", () => {
    expect(scatterTier(50, 50)).toBe("circles");
    expect(scatterTier(51, 50)).toBe("bins");
  });
});

describe("scatter bins", () => {
  it("counts cells per group and sizes by count", () => {
    const points = normalizeScatterPoints([
      { x: 10, y: 10, group: "A" },
      { x: 11, y: 11, group: "A" },
      { x: 90, y: 90, group: "A" },
      { x: 10, y: 10, group: "B" },
    ]);
    const bins = scatterBins(
      points,
      (value) => value,
      (value) => value,
      { x: 0, y: 0, width: 100, height: 100 },
      4,
      20,
    );

    const a = bins.filter((bin) => bin.group === "A");
    const b = bins.filter((bin) => bin.group === "B");
    expect(a).toHaveLength(2);
    expect(b).toHaveLength(1);
    expect(a[0].count).toBe(2);
    expect(a[0].radius).toBe(20);
    expect(a[1].radius).toBeLessThan(20);
    expect(b[0].radius).toBeCloseTo(15.31, 2);
  });

  it("is deterministic", () => {
    const points = normalizeScatterPoints(scatterChartPoints);
    const first = scatterBins(
      points,
      (v) => v * 4,
      (v) => v * 3,
      {
        x: 0,
        y: 0,
        width: 400,
        height: 300,
      },
    );
    const second = scatterBins(
      points,
      (v) => v * 4,
      (v) => v * 3,
      {
        x: 0,
        y: 0,
        width: 400,
        height: 300,
      },
    );
    expect(first).toEqual(second);
  });
});

describe("scatter viewBox mapping", () => {
  it("centres a narrow letterboxed box", () => {
    const fit = fitViewBox({ width: 640, height: 260 }, { width: 320, height: 260 });
    expect(fit.scale).toBe(0.5);
    expect(fit.offsetX).toBe(0);
    expect(fit.offsetY).toBe(65);

    const point = viewBoxToBox(
      { x: 338, y: 117 },
      { width: 640, height: 260 },
      { width: 320, height: 260 },
    );
    expect(point.x).toBeCloseTo(169);
    expect(point.y).toBeCloseTo(123.5);
    const back = boxToViewBox(point, { width: 640, height: 260 }, { width: 320, height: 260 });
    expect(back?.x).toBeCloseTo(338);
    expect(back?.y).toBeCloseTo(117);
  });

  it("keeps the mapping correct in a very narrow box", () => {
    const fit = fitViewBox({ width: 640, height: 260 }, { width: 160, height: 260 });
    expect(fit.scale).toBe(0.25);
    expect(fit.offsetX).toBe(0);
    expect(fit.offsetY).toBe(97.5);
    const point = viewBoxToBox(
      { x: 640, y: 260 },
      { width: 640, height: 260 },
      { width: 160, height: 260 },
    );
    expect(point.x).toBeCloseTo(160);
    expect(point.y).toBeCloseTo(162.5);
  });

  it("centres a wide box on the horizontal axis", () => {
    const fit = fitViewBox({ width: 640, height: 260 }, { width: 800, height: 260 });
    expect(fit.scale).toBe(1);
    expect(fit.offsetX).toBe(80);
    expect(fit.offsetY).toBe(0);
  });

  it("returns no inverse when the box has no size", () => {
    const fit = fitViewBox({ width: 640, height: 260 }, { width: 0, height: 0 });
    expect(fit).toEqual({ scale: 0, offsetX: 0, offsetY: 0 });
    expect(
      boxToViewBox({ x: 1, y: 1 }, { width: 640, height: 260 }, { width: 0, height: 0 }),
    ).toBeNull();
  });
});

describe("scatter manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(scatterChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["point-select", "onPointSelect"],
      ["group-toggle", "onGroupToggle"],
    ]);

    const properties = AngaScatterChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      scatterChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of scatterChartManifest.props as ReadonlyArray<{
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
    const styles = AngaScatterChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of scatterChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
