import { describe, expect, it } from "vite-plus/test";
import {
  FUNNEL_MIN_STAGE_SIZE,
  funnelConversions,
  funnelGeometry,
  funnelSummary,
  funnelTable,
  normalizeFunnel,
} from "../../../src/web/chart/core/funnel.ts";
import { AngaFunnelChart } from "../../../src/web/funnel-chart/element.ts";
import { funnelChartManifest } from "../../../src/web/funnel-chart/manifest.ts";

function finiteStages(count: number, value = 100): { label: string; value: number }[] {
  const stages: { label: string; value: number }[] = [];
  for (let index = 0; index < count; index += 1) {
    stages.push({ label: `Stage ${index + 1}`, value: Math.max(1, value - index * 10) });
  }
  return stages;
}

function assertFiniteGeometry(path: string): void {
  expect(path).not.toContain("NaN");
  expect(path).not.toContain("Infinity");
}

describe("funnel model", () => {
  it("keeps author order and reads invalid values as zero", () => {
    const model = normalizeFunnel([
      { id: "visit", label: "Visit", value: 100 },
      { label: "Sign-up", value: 40 },
      { label: "Zero", value: 0 },
      { label: "Negative", value: -5 },
      { label: "NaN", value: Number.NaN },
      { label: "", value: Number.POSITIVE_INFINITY },
    ]);

    expect(model.stages.map((stage) => stage.value)).toEqual([100, 40, 0, 0, 0, 0]);
    expect(model.reference).toBe(100);
    expect(model.stages[0].id).toBe("visit");
    expect(model.stages[1].id).toBe("stage-2");
    expect(model.stages[5].label).toBe("Stage 6");
    expect(model.stages.map((stage) => stage.tone).slice(0, 3)).toEqual([
      "series-1",
      "series-2",
      "series-3",
    ]);
  });

  it("uses the largest value when the first stage is not positive", () => {
    expect(
      normalizeFunnel([
        { label: "Zero", value: 0 },
        { label: "Ten", value: 10 },
        { label: "Five", value: 5 },
      ]).reference,
    ).toBe(10);

    expect(normalizeFunnel([]).reference).toBe(1);
    expect(normalizeFunnel(undefined).stages).toEqual([]);
  });
});

describe("funnel conversions", () => {
  it("computes the share of the first stage and the previous stage", () => {
    const rows = funnelConversions([
      { label: "A", value: 100 },
      { label: "B", value: 40 },
      { label: "C", value: 0 },
      { label: "D", value: 10 },
    ]);

    expect(rows.map((row) => row.share)).toEqual([1, 0.4, 0, 0.1]);
    expect(rows.map((row) => row.conversion)).toEqual([1, 0.4, 0, 0]);
    expect(rows.every((row) => Number.isFinite(row.share))).toBe(true);
    expect(rows.every((row) => Number.isFinite(row.conversion))).toBe(true);
  });

  it("accepts a normalized model", () => {
    const model = normalizeFunnel([
      { label: "A", value: 50 },
      { label: "B", value: 25 },
    ]);
    expect(funnelConversions(model).map((row) => row.conversion)).toEqual([1, 0.5]);
  });
});

describe("funnel geometry", () => {
  it("draws one full-width trapezoid for one stage", () => {
    const geometry = funnelGeometry([{ label: "Only", value: 10 }], {
      width: 640,
      height: 320,
    });

    expect(geometry.stages).toHaveLength(1);
    const [stage] = geometry.stages;
    expect(stage?.leadingSize).toBeCloseTo(624);
    expect(stage?.trailingSize).toBeCloseTo(624);
    expect(stage?.band.width).toBeCloseTo(624);
    expect(stage?.band.height).toBeCloseTo(304);
    expect(stage?.box.y).toBeCloseTo(8);
    expect(stage?.path.startsWith("M")).toBe(true);
    assertFiniteGeometry(stage?.path ?? "");
  });

  it("keeps two stages proportional and joined at the boundary", () => {
    const geometry = funnelGeometry(
      [
        { label: "Top", value: 100 },
        { label: "Next", value: 50 },
      ],
      { width: 640, height: 320, gap: 0 },
    );
    const [first, second] = geometry.stages;

    expect(first?.leadingSize).toBeCloseTo(624);
    expect(second?.leadingSize).toBeCloseTo(312);
    expect(first?.trailingSize).toBeCloseTo(312);
    expect(second?.trailingSize).toBeCloseTo(312);
    expect((first?.band.y ?? 0) + (first?.band.height ?? 0)).toBeCloseTo(second?.band.y ?? 0);
    assertFiniteGeometry(first?.path ?? "");
    assertFiniteGeometry(second?.path ?? "");
  });

  it("keeps six stages finite and inside the plot", () => {
    const stages = [
      { label: "One", value: 100 },
      { label: "Two", value: 85 },
      { label: "Three", value: 60 },
      { label: "Four", value: 40 },
      { label: "Five", value: 20 },
      { label: "Six", value: 5 },
    ];
    const geometry = funnelGeometry(stages, { width: 640, height: 320 });

    expect(geometry.stages).toHaveLength(6);
    for (const stage of geometry.stages) {
      expect(Number.isFinite(stage.center.x)).toBe(true);
      expect(Number.isFinite(stage.center.y)).toBe(true);
      expect(stage.center.x).toBeGreaterThanOrEqual(0);
      expect(stage.center.y).toBeGreaterThanOrEqual(0);
      expect(stage.center.y).toBeLessThanOrEqual(320);
      expect(stage.leadingSize).toBeGreaterThanOrEqual(FUNNEL_MIN_STAGE_SIZE);
      assertFiniteGeometry(stage.path);
    }
  });

  it("keeps zero and negative stages visible at the minimum size", () => {
    const geometry = funnelGeometry(
      [
        { label: "Big", value: 1000 },
        { label: "Tiny", value: 0.01 },
        { label: "Zero", value: 0 },
        { label: "Negative", value: -4 },
      ],
      { width: 640, height: 320 },
    );

    for (const stage of geometry.stages) {
      expect(stage.leadingSize).toBeGreaterThanOrEqual(FUNNEL_MIN_STAGE_SIZE);
      expect(stage.trailingSize).toBeGreaterThanOrEqual(FUNNEL_MIN_STAGE_SIZE);
      assertFiniteGeometry(stage.path);
    }
    expect(geometry.stages[2]?.share).toBe(0);
  });

  it("draws an all-zero model without NaN", () => {
    const geometry = funnelGeometry(
      [
        { label: "A", value: 0 },
        { label: "B", value: 0 },
      ],
      { width: 640, height: 320 },
    );

    expect(geometry.reference).toBe(1);
    for (const stage of geometry.stages) {
      expect(stage.leadingSize).toBe(FUNNEL_MIN_STAGE_SIZE);
      assertFiniteGeometry(stage.path);
    }
  });

  it("runs start to end in a horizontal funnel and mirrors in RTL", () => {
    const stages = [
      { label: "Start", value: 100 },
      { label: "Middle", value: 60 },
      { label: "End", value: 20 },
    ];
    const ltr = funnelGeometry(stages, { width: 640, height: 320, orientation: "horizontal" });
    const rtl = funnelGeometry(stages, {
      width: 640,
      height: 320,
      orientation: "horizontal",
      rtl: true,
    });

    expect(ltr.rtl).toBe(false);
    expect(ltr.stages[0]?.band.x ?? 0).toBeLessThan(ltr.stages[1]?.band.x ?? 0);
    expect(ltr.stages[1]?.band.x ?? 0).toBeLessThan(ltr.stages[2]?.band.x ?? 0);
    expect(rtl.rtl).toBe(true);
    expect(rtl.stages[0]?.band.x ?? 0).toBeGreaterThan(rtl.stages[1]?.band.x ?? 0);
    expect(rtl.stages[1]?.band.x ?? 0).toBeGreaterThan(rtl.stages[2]?.band.x ?? 0);
    for (const stage of [...ltr.stages, ...rtl.stages]) assertFiniteGeometry(stage.path);
  });

  it("keeps a vertical funnel centred when RTL is requested", () => {
    const stages = finiteStages(3);
    const ltr = funnelGeometry(stages, { width: 640, height: 320 });
    const rtl = funnelGeometry(stages, { width: 640, height: 320, rtl: true });
    expect(rtl.stages[0]?.band.x).toBe(ltr.stages[0]?.band.x);
    expect(rtl.stages[0]?.center.y).toBe(ltr.stages[0]?.center.y);
  });

  it("returns an empty model for empty or missing data", () => {
    const geometry = funnelGeometry(undefined, { width: 640, height: 320 });
    expect(geometry.stages).toEqual([]);
    expect(geometry.width).toBe(640);
    expect(geometry.height).toBe(320);

    const invalid = funnelGeometry([{ label: "NaN", value: Number.NaN }], {
      width: Number.NaN,
      height: Number.NaN,
    });
    expect(invalid.width).toBe(640);
    expect(invalid.height).toBe(320);
    assertFiniteGeometry(invalid.stages[0]?.path ?? "");
  });

  it("handles 10000 stages without spread arguments", () => {
    const stages: { label: string; value: number }[] = [];
    for (let index = 0; index < 10000; index += 1) {
      stages.push({ label: `Stage ${index + 1}`, value: 10000 - index });
    }
    const geometry = funnelGeometry(stages, { width: 640, height: 320 });

    expect(geometry.stages).toHaveLength(10000);
    const last = geometry.stages[geometry.stages.length - 1];
    expect(last?.index).toBe(9999);
    expect(Number.isFinite(last?.center.y ?? Number.NaN)).toBe(true);
    expect(last?.band.y).toBeLessThanOrEqual(320);
    assertFiniteGeometry(last?.path ?? "");
  });
});

describe("funnel table", () => {
  it("lists the value, share and conversion", () => {
    const table = funnelTable(
      [
        { label: "Visit", value: 100 },
        { label: "Sign-up", value: 25 },
      ],
      {
        formatValue: (value) => `${value} users`,
        formatPercent: (ratio) => `${Math.round(ratio * 100)}%`,
      },
    );

    expect(table.columns).toEqual(["Stage", "Value", "Share of first", "From previous"]);
    expect(table.rows).toEqual([
      ["Visit", "100 users", "100%", "100%"],
      ["Sign-up", "25 users", "25%", "25%"],
    ]);
    expect(table.caption).toBe("Funnel");
  });

  it("states the 200 row cap", () => {
    const table = funnelTable(finiteStages(250));
    expect(table.rows).toHaveLength(200);
    expect(table.caption).toContain("Showing the first 200 of 250 stages");
  });

  it("copes with an empty funnel", () => {
    const table = funnelTable(undefined, { emptyText: "Nothing here" });
    expect(table.rows).toEqual([]);
    expect(table.caption).toBe("Funnel. Nothing here");
  });
});

describe("funnel summary", () => {
  it("summarises the stages and the overall conversion", () => {
    const summary = funnelSummary(
      [
        { label: "Visit", value: 200 },
        { label: "Buy", value: 50 },
      ],
      {
        title: "Checkout",
        formatValue: (value) => `${value}`,
        formatPercent: (ratio) => `${Math.round(ratio * 100)} percent`,
      },
    );

    expect(summary).toContain("Checkout");
    expect(summary).toContain("2 stages");
    expect(summary).toContain("Starts at 200");
    expect(summary).toContain("Ends at 50");
    expect(summary).toContain("Overall conversion 25 percent");
  });

  it("uses the empty text when there are no stages", () => {
    expect(funnelSummary([], { title: "Checkout", emptyText: "No data" })).toBe(
      "Checkout. No data",
    );
  });
});

describe("funnel manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(funnelChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["stage-select", "onStageSelect"],
    ]);

    const properties = AngaFunnelChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      funnelChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of funnelChartManifest.props as ReadonlyArray<{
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
    const styles = AngaFunnelChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of funnelChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
