import { describe, expect, it } from "vite-plus/test";
import { TAU, arcPath } from "../../../src/web/chart/core/index.ts";
import {
  AngaPieChart,
  PIE_LABEL_MIN_SHARE,
  buildPieModel,
  pieGeometry,
} from "../../../src/web/pie-chart/element.ts";
import { pieChartManifest } from "../../../src/web/pie-chart/manifest.ts";

describe("pie model", () => {
  it("keeps negative slices out of the ring but in the model", () => {
    const model = buildPieModel([
      { id: "a", label: "Alpha", value: 50 },
      { id: "b", label: "Beta", value: 30 },
      { id: "n", label: "Negative", value: -10 },
      { id: "z", label: "Zero", value: 0 },
    ]);

    expect(model.total).toBe(80);
    expect(model.slices).toHaveLength(4);
    expect(model.slices[0].share).toBeCloseTo(0.625);
    expect(model.slices[1].share).toBeCloseTo(0.375);
    expect(model.slices[2].share).toBe(0);
    expect(model.slices[3].share).toBe(0);
    expect(model.slices[2].value).toBe(-10);
  });

  it("merges the smallest tail into Other", () => {
    const model = buildPieModel(
      [
        { label: "One", value: 50 },
        { label: "Two", value: 30 },
        { label: "Three", value: 10 },
        { label: "Four", value: 5 },
        { label: "Five", value: 5 },
      ],
      { maxSlices: 3, otherLabel: "Rest" },
    );

    expect(model.slices.map((slice) => slice.label)).toEqual(["One", "Two", "Rest"]);
    expect(model.slices[2].value).toBe(20);
    expect(model.slices[2].id).toBe("other");
    expect(model.slices[2].tone).toBe("muted");
    expect(model.total).toBe(100);
    expect(model.slices[2].share).toBeCloseTo(0.2);
  });

  it("applies the start and pad angles", () => {
    const model = buildPieModel(
      [
        { label: "A", value: 1 },
        { label: "B", value: 1 },
      ],
      { startAngle: 1, padAngle: 0.2 },
    );

    expect(model.slices[0].start).toBeCloseTo(1.1);
    expect(model.slices[0].end).toBeCloseTo(1 + Math.PI - 0.1);
    expect(model.slices[1].end).toBeCloseTo(1 + TAU - 0.1);
  });

  it("uses a full circle for one positive slice", () => {
    const model = buildPieModel([{ label: "All", value: 10 }], { padAngle: 0 });
    expect(model.total).toBe(10);
    expect(model.slices[0].share).toBe(1);
    expect(model.slices[0].end - model.slices[0].start).toBeCloseTo(TAU);
  });

  it("draws a near-full slice as a large arc, not a full circle", () => {
    const model = buildPieModel(
      [
        { label: "Big", value: 99 },
        { label: "Small", value: 1 },
      ],
      { padAngle: 0 },
    );
    const big = model.slices[0];
    expect(big.end - big.start).toBeGreaterThan(Math.PI);
    expect(big.end - big.start).toBeCloseTo(TAU * 0.99);
    const path = arcPath(50, 50, 40, 0, big.start, big.end);
    expect(path).toContain("A40,40 0 1 1");
    expect(path.endsWith("Z")).toBe(true);
  });

  it("clamps a pad angle that would erase a tiny slice", () => {
    const model = buildPieModel(
      [
        { label: "Big", value: 1 },
        { label: "Tiny", value: 0.001 },
      ],
      { padAngle: 3 },
    );
    const tiny = model.slices[1];
    expect(tiny.end).toBeCloseTo(tiny.start);
  });

  it("merges every positive slice when maxSlices is one", () => {
    const model = buildPieModel(
      [
        { label: "A", value: 50 },
        { label: "B", value: 30 },
      ],
      { maxSlices: 1, otherLabel: "Rest" },
    );
    expect(model.slices).toHaveLength(1);
    expect(model.slices[0]).toMatchObject({ id: "other", label: "Rest", value: 80 });
  });

  it("copes with empty and invalid data", () => {
    const model = buildPieModel(undefined);
    expect(model.slices).toEqual([]);
    expect(model.total).toBe(0);

    const invalid = buildPieModel([{ label: "", value: Number.NaN }]);
    expect(invalid.slices[0].label).toBe("Slice 1");
    expect(invalid.slices[0].value).toBe(0);
    expect(invalid.slices[0].share).toBe(0);
  });
});

describe("pie geometry", () => {
  it("derives a donut inner radius from the outer radius", () => {
    const geometry = pieGeometry(240, 0.6);
    expect(geometry.width).toBe(320);
    expect(geometry.height).toBe(240);
    expect(geometry.cx).toBe(160);
    expect(geometry.cy).toBe(120);
    expect(geometry.outerRadius).toBe(76);
    expect(geometry.innerRadius).toBeCloseTo(45.6);
  });

  it("clamps the inner radius and the height", () => {
    const wide = pieGeometry(240, 2);
    expect(wide.innerRadius).toBeCloseTo(wide.outerRadius * 0.95);

    const low = pieGeometry(40, 0);
    expect(low.height).toBe(120);
    expect(low.outerRadius).toBe(16);
    expect(low.innerRadius).toBe(0);

    const negative = pieGeometry(240, -1);
    expect(negative.innerRadius).toBe(0);

    const invalid = pieGeometry(Number.NaN, Number.NaN);
    expect(invalid.height).toBe(240);
    expect(invalid.innerRadius).toBe(0);
  });

  it("exposes the label threshold", () => {
    expect(PIE_LABEL_MIN_SHARE).toBeGreaterThan(0);
    expect(PIE_LABEL_MIN_SHARE).toBeLessThan(0.1);
  });
});

describe("pie manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(pieChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["slice-toggle", "onSliceToggle"],
    ]);

    const properties = AngaPieChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      pieChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of pieChartManifest.props as ReadonlyArray<{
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
    const styles = AngaPieChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of pieChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
