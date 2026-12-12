import { describe, expect, it } from "vite-plus/test";
import {
  GAUGE_DEFAULT_END,
  GAUGE_DEFAULT_START,
  gaugeAngle,
  gaugeAngles,
  gaugeDomain,
  gaugeFormat,
  gaugeGeometry,
  gaugeSummary,
  gaugeTicks,
  gaugeValue,
  gaugeValueText,
  gaugeZones,
} from "../../../src/web/chart/core/gauge.ts";
import { AngaGaugeChart } from "../../../src/web/gauge-chart/element.ts";
import { buildGaugeModel } from "../../../src/web/gauge-chart/model.ts";
import { gaugeChartManifest } from "../../../src/web/gauge-chart/manifest.ts";

function isFiniteNumber(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value);
}

describe("gauge domain", () => {
  it("keeps a finite domain", () => {
    expect(gaugeDomain(0, 100)).toEqual({ min: 0, max: 100 });
    expect(gaugeDomain(-10, 10)).toEqual({ min: -10, max: 10 });
    expect(gaugeDomain(0.5, 1.5)).toEqual({ min: 0.5, max: 1.5 });
  });

  it("falls back to 0 to 100 for a reversed, equal or non-finite domain", () => {
    expect(gaugeDomain(100, 0)).toEqual({ min: 0, max: 100 });
    expect(gaugeDomain(5, 5)).toEqual({ min: 0, max: 100 });
    expect(gaugeDomain(Number.NaN, 10)).toEqual({ min: 0, max: 100 });
    expect(gaugeDomain(0, Number.POSITIVE_INFINITY)).toEqual({ min: 0, max: 100 });
  });
});

describe("gauge value", () => {
  const domain = { min: 0, max: 100 };

  it("clamps a value into the domain", () => {
    expect(gaugeValue(-5, domain)).toBe(0);
    expect(gaugeValue(50, domain)).toBe(50);
    expect(gaugeValue(150, domain)).toBe(100);
    expect(gaugeValue(15, { min: 10, max: 20 })).toBe(15);
    expect(gaugeValue(5, { min: 10, max: 20 })).toBe(10);
  });

  it("reads a non-finite value as the domain minimum", () => {
    expect(gaugeValue(Number.NaN, { min: 10, max: 20 })).toBe(10);
    expect(gaugeValue(Number.POSITIVE_INFINITY, domain)).toBe(0);
  });
});

describe("gauge angles", () => {
  it("uses the default arc", () => {
    expect(gaugeAngles()).toEqual({
      startAngle: GAUGE_DEFAULT_START,
      endAngle: GAUGE_DEFAULT_END,
    });
    expect(gaugeAngles(Number.NaN, Number.NaN)).toEqual({
      startAngle: 220,
      endAngle: 500,
    });
  });

  it("rejects a reversed or tiny arc", () => {
    expect(gaugeAngles(500, 220)).toEqual({ startAngle: 220, endAngle: 500 });
    expect(gaugeAngles(10, 10.5)).toEqual({ startAngle: 220, endAngle: 500 });
    expect(gaugeAngles(0, 0)).toEqual({ startAngle: 220, endAngle: 500 });
  });

  it("clamps the sweep to one full turn", () => {
    expect(gaugeAngles(0, 360)).toEqual({ startAngle: 0, endAngle: 360 });
    expect(gaugeAngles(0, 720)).toEqual({ startAngle: 0, endAngle: 360 });
    expect(gaugeAngles(-140, 140)).toEqual({ startAngle: -140, endAngle: 140 });
  });

  it("maps a value to a degree along the arc", () => {
    expect(gaugeAngle(0, { min: 0, max: 100 }, 0, 360)).toBe(0);
    expect(gaugeAngle(50, { min: 0, max: 100 }, 0, 360)).toBe(180);
    expect(gaugeAngle(100, { min: 0, max: 100 }, 0, 360)).toBe(360);
    expect(gaugeAngle(72, { min: 0, max: 100 })).toBeCloseTo(421.6);
    expect(gaugeAngle(72, { min: 0, max: 100 }, 500, 220)).toBeCloseTo(421.6);
  });
});

describe("gauge zones", () => {
  const domain = { min: 0, max: 100 };

  it("clamps, drops and sorts the zones", () => {
    const zones = gaugeZones(
      [
        { from: 70, to: 120, label: "High" },
        { from: -20, to: 30, label: "Low" },
        { from: 50, to: 50, label: "Empty" },
        { from: Number.NaN, to: 20, label: "Invalid" },
      ],
      domain,
    );

    expect(zones.map((zone) => [zone.label, zone.from, zone.to])).toEqual([
      ["Low", 0, 30],
      ["High", 70, 100],
    ]);
    expect(zones[0]?.startAngle).toBeCloseTo(220);
    expect(zones[0]?.endAngle).toBeCloseTo(304);
    expect(zones[1]?.endAngle).toBeCloseTo(500);
  });

  it("makes the later zone win an overlap", () => {
    const zones = gaugeZones(
      [
        { from: 0, to: 60, label: "First" },
        { from: 40, to: 100, label: "Second" },
      ],
      domain,
    );

    expect(zones.map((zone) => [zone.label, zone.from, zone.to])).toEqual([
      ["First", 0, 40],
      ["Second", 40, 100],
    ]);
  });

  it("splits an earlier zone around a later zone", () => {
    const zones = gaugeZones(
      [
        { from: 0, to: 80, label: "Outer" },
        { from: 20, to: 40, label: "Inner" },
      ],
      domain,
    );

    expect(zones.map((zone) => [zone.label, zone.from, zone.to])).toEqual([
      ["Outer", 0, 20],
      ["Inner", 20, 40],
      ["Outer", 40, 80],
    ]);
  });

  it("keeps a full domain covered by adjacent zones", () => {
    const zones = gaugeZones(
      [
        { from: 0, to: 50 },
        { from: 50, to: 100 },
      ],
      domain,
    );
    expect(zones).toHaveLength(2);
    expect(zones[0]?.to).toBe(50);
    expect(zones[1]?.from).toBe(50);
  });

  it("normalises ten thousand zones without spread arguments", () => {
    const zones = Array.from({ length: 10_000 }, (_, index) => ({
      from: index * 0.01,
      to: index * 0.01 + 0.02,
      label: `Zone ${index}`,
    }));
    const normalized = gaugeZones(zones, domain);

    expect(normalized.length).toBeGreaterThan(0);
    expect(normalized.length).toBeLessThanOrEqual(10_000);
    expect(normalized.every((zone) => isFiniteNumber(zone.from) && isFiniteNumber(zone.to))).toBe(
      true,
    );

    const geometry = gaugeGeometry({ value: 50, zones });
    expect(geometry.zoneArcs.length).toBe(normalized.length);
    expect(
      geometry.zoneArcs.every(
        (zone) => isFiniteNumber(zone.startAngle) && zone.path.startsWith("M"),
      ),
    ).toBe(true);
  });
});

describe("gauge ticks", () => {
  it("spaces the ticks evenly and includes both ends", () => {
    expect(gaugeTicks({ min: 0, max: 100 }, 5)).toEqual([0, 25, 50, 75, 100]);
    expect(gaugeTicks({ min: 0, max: 1 }, 3)).toEqual([0, 0.5, 1]);
    expect(gaugeTicks({ min: 10, max: 20 }, 2)).toEqual([10, 20]);
  });

  it("reads a bad count as five", () => {
    expect(gaugeTicks({ min: 0, max: 100 }, Number.NaN)).toHaveLength(5);
  });

  it("accepts zero and one tick", () => {
    expect(gaugeTicks({ min: 0, max: 100 }, 0)).toEqual([]);
    expect(gaugeTicks({ min: 5, max: 5 }, 1)).toEqual([0]);
  });

  it("caps the count at fifty", () => {
    expect(gaugeTicks({ min: 0, max: 100 }, 10_000)).toHaveLength(50);
  });
});

describe("gauge geometry", () => {
  it("derives finite geometry from the height", () => {
    const geometry = gaugeGeometry({ value: 72, height: 220 });

    expect(geometry.size).toBe(220);
    expect(geometry.width).toBe(220);
    expect(geometry.height).toBe(220);
    expect(geometry.center).toEqual({ x: 110, y: 110 });
    expect(geometry.radius).toBeCloseTo(85.28);
    expect(geometry.thickness).toBeCloseTo(10.23);
    expect(geometry.startAngle).toBe(220);
    expect(geometry.endAngle).toBe(500);
    expect(geometry.valueAngle).toBeCloseTo(421.6);
    expect(geometry.arcPath.startsWith("M")).toBe(true);
    expect(geometry.trackPath.endsWith("Z")).toBe(true);
    expect(geometry.targetAngle).toBeNull();
    expect(geometry.zoneArcs).toEqual([]);
    expect(geometry.tickMarks).toHaveLength(5);
  });

  it("keeps every number finite", () => {
    const geometry = gaugeGeometry({
      value: Number.NaN,
      min: 5,
      max: 5,
      startAngle: Number.NaN,
      endAngle: Number.POSITIVE_INFINITY,
      height: Number.NaN,
      target: 80,
      tickCount: 7,
      zones: [
        { from: 0, to: 40, tone: "gain" },
        { from: 60, to: 120, tone: "danger" },
      ],
    });

    expect(geometry.radius).toBeGreaterThanOrEqual(1);
    expect(geometry.radius).toBeLessThan(geometry.size);
    expect(isFiniteNumber(geometry.thickness)).toBe(true);
    expect(isFiniteNumber(geometry.valueAngle)).toBe(true);
    expect(isFiniteNumber(geometry.valuePoint.x)).toBe(true);
    expect(isFiniteNumber(geometry.valuePoint.y)).toBe(true);
    expect(geometry.arcPath).toBe("");
    expect(geometry.zoneArcs).toHaveLength(2);
    expect(geometry.targetAngle).not.toBeNull();
    for (const tick of geometry.tickMarks) {
      expect(isFiniteNumber(tick.angle)).toBe(true);
      expect(isFiniteNumber(tick.x1)).toBe(true);
      expect(isFiniteNumber(tick.y1)).toBe(true);
      expect(isFiniteNumber(tick.x2)).toBe(true);
      expect(isFiniteNumber(tick.y2)).toBe(true);
    }
  });

  it("clamps the height", () => {
    expect(gaugeGeometry({ height: 10 }).size).toBe(120);
    expect(gaugeGeometry({ height: 5000 }).size).toBe(1000);
    expect(gaugeGeometry({ height: Number.NaN }).size).toBe(220);
  });

  it("maps a target to an angle inside the domain", () => {
    expect(gaugeGeometry({ value: 72, target: 80 }).targetAngle).toBeCloseTo(444);
    expect(gaugeGeometry({ value: 72, target: 200 }).targetAngle).toBeCloseTo(500);
    expect(gaugeGeometry({ value: 72, target: Number.NaN }).targetAngle).toBeNull();
    expect(gaugeGeometry({ value: 72, target: null }).targetAngle).toBeNull();
  });

  it("keeps the geometry independent of direction", () => {
    const ltr = gaugeGeometry({ value: 60, height: 220, target: 80 });
    const rtl = gaugeGeometry({ value: 60, height: 220, target: 80 });

    expect(rtl).toEqual(ltr);
    expect(ltr.center.x).toBe(ltr.size / 2);
    expect(ltr.valuePoint.x).toBeGreaterThan(ltr.center.x);
    const first = ltr.tickMarks[0];
    const last = ltr.tickMarks[ltr.tickMarks.length - 1];
    expect((first?.x1 ?? 0) + (last?.x1 ?? 0)).toBeCloseTo(ltr.size);
  });

  it("draws the target arc as a full turn when the sweep is one turn", () => {
    const geometry = gaugeGeometry({ value: 50, startAngle: 0, endAngle: 360 });
    expect(geometry.trackPath).toContain("a");
    expect(geometry.trackPath.match(/M/g)).toHaveLength(2);
    expect(geometry.trackPath.endsWith("Z")).toBe(true);
  });
});

describe("gauge text", () => {
  it("builds the summary sentence", () => {
    expect(gaugeSummary(72, { min: 0, max: 100 })).toBe("72 of 100, 72 percent");
    expect(gaugeSummary(72, { min: 0, max: 100 }, { target: 80 })).toBe(
      "72 of 100, 72 percent, target 80",
    );
    expect(gaugeSummary(150, { min: 0, max: 100 })).toBe("100 of 100, 100 percent");
    expect(gaugeSummary(-5, { min: 0, max: 100 }, { target: 120 })).toBe(
      "0 of 100, 0 percent, target 100",
    );
  });

  it("reads a non-finite value as the empty text", () => {
    expect(gaugeSummary(Number.NaN, { min: 0, max: 100 })).toBe("No data");
    expect(gaugeSummary(Number.NaN, { min: 0, max: 100 }, { emptyText: "Nothing here" })).toBe(
      "Nothing here",
    );
  });

  it("formats the value for a locale", () => {
    expect(gaugeValueText(1234.567, { format: "number", locale: "en-US" })).toBe("1,234.57");
    expect(gaugeValueText(0.72, { format: "percent", locale: "en-US" })).toBe("72%");
    expect(gaugeValueText(72, { format: "currency", currency: "USD", locale: "en-US" })).toBe(
      "$72.00",
    );
  });

  it("falls back on a bad locale, currency or format", () => {
    expect(gaugeValueText(12.5, { format: "currency", currency: "NOPE" })).toBe("12.5");
    expect(gaugeValueText(12.5, { locale: "not-a-locale" })).toBe("12.5");
    expect(gaugeValueText(12.5, { format: "nonsense" })).toBe("12.5");
    expect(gaugeValueText(Number.NaN)).toBe("");
  });

  it("maps an unknown format to number", () => {
    expect(gaugeFormat("currency")).toBe("currency");
    expect(gaugeFormat("percent")).toBe("percent");
    expect(gaugeFormat("compact")).toBe("compact");
    expect(gaugeFormat("nonsense")).toBe("number");
    expect(gaugeFormat(undefined)).toBe("number");
  });
});

describe("gauge model", () => {
  const base = {
    value: 72,
    min: 0,
    max: 100,
    startAngle: 220,
    endAngle: 500,
    label: "Revenue",
    valueLabel: "",
    format: "number",
    currency: "USD",
    locale: "en-US",
    zones: [],
    target: 80,
    showTarget: true,
    showTicks: true,
    tickCount: 5,
    height: 220,
    emptyText: "No data",
  };

  it("builds the text and the target", () => {
    const model = buildGaugeModel(base);

    expect(model.empty).toBe(false);
    expect(model.value).toBe(72);
    expect(model.percent).toBeCloseTo(0.72);
    expect(model.valueText).toBe("72");
    expect(model.caption).toBe("Revenue");
    expect(model.detail).toBe("");
    expect(model.summary).toBe("72 of 100, 72 percent, target 80");
    expect(model.target).toBe(80);
    expect(model.targetAngle).toBeCloseTo(444);
    expect(model.ticks).toHaveLength(5);
    expect(model.description).toContain("Revenue");
  });

  it("uses a fallback caption and an optional detail line", () => {
    expect(buildGaugeModel({ ...base, label: "  " }).caption).toBe("Gauge");
    expect(buildGaugeModel({ ...base, valueLabel: "vs plan" }).detail).toBe("vs plan");
  });

  it("hides the target and the ticks on request", () => {
    const model = buildGaugeModel({ ...base, showTarget: false, showTicks: false });
    expect(model.target).toBe(80);
    expect(model.targetAngle).toBeNull();
    expect(model.ticks).toEqual([]);
  });

  it("is empty for a non-finite value", () => {
    const model = buildGaugeModel({ ...base, value: Number.NaN });
    expect(model.empty).toBe(true);
    expect(model.valueText).toBe("");
    expect(model.summary).toBe("No data");
    expect(model.geometry.arcPath).toBe("");
  });
});

describe("gauge manifest", () => {
  it("keeps the public property metadata aligned", () => {
    const properties = AngaGaugeChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      gaugeChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of gaugeChartManifest.props as ReadonlyArray<{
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
    const styles = AngaGaugeChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of gaugeChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
