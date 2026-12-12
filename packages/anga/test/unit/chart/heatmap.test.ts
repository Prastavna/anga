import { describe, expect, it } from "vite-plus/test";
import {
  heatmapCells,
  heatmapDomain,
  heatmapIntensity,
  heatmapPivot,
  heatmapPreview,
  heatmapTable,
  heatmapTicks,
} from "../../../src/web/chart/core/heatmap.ts";
import {
  AngaHeatmapChart,
  HEATMAP_MAX_CELLS,
  heatmapLabelIndexes,
  resolveHeatmapDomain,
} from "../../../src/web/heatmap-chart/element.ts";
import { heatmapChartManifest } from "../../../src/web/heatmap-chart/manifest.ts";

describe("heatmap domain", () => {
  it("ignores null and non-finite values", () => {
    expect(
      heatmapDomain([
        [1, 2],
        [null, Number.NaN],
        [Number.POSITIVE_INFINITY, 4],
      ]),
    ).toEqual({ min: 1, max: 4 });
  });

  it("reads an empty matrix as zero", () => {
    expect(heatmapDomain([])).toEqual({ min: 0, max: 0 });
    expect(heatmapDomain([[null]])).toEqual({ min: 0, max: 0 });
    expect(heatmapDomain(undefined)).toEqual({ min: 0, max: 0 });
  });

  it("applies explicit bounds and keeps the data side when one side is auto", () => {
    expect(resolveHeatmapDomain([[1, 2]], 0, 0)).toEqual({ min: 1, max: 2 });
    expect(resolveHeatmapDomain([[1, 2]], 0, 4)).toEqual({ min: 1, max: 4 });
    expect(resolveHeatmapDomain([[1, 2]], -1, 0)).toEqual({ min: -1, max: 2 });
    expect(resolveHeatmapDomain([], 0, 0)).toEqual({ min: 0, max: 0 });
    expect(resolveHeatmapDomain([[1, 2]], 5, 1)).toEqual({ min: 1, max: 5 });
  });
});

describe("heatmap intensity", () => {
  const sequential = { min: 0, max: 10 };

  it("maps the sequential ends exactly", () => {
    expect(heatmapIntensity(0, sequential, "sequential")).toBe(0);
    expect(heatmapIntensity(5, sequential, "sequential")).toBe(0.5);
    expect(heatmapIntensity(10, sequential, "sequential")).toBe(1);
  });

  it("clamps sequential values outside the domain", () => {
    expect(heatmapIntensity(-5, sequential, "sequential")).toBe(0);
    expect(heatmapIntensity(15, sequential, "sequential")).toBe(1);
  });

  it("uses 0 as the diverging midpoint across zero", () => {
    const domain = { min: -10, max: 10 };
    expect(heatmapPivot(domain)).toBe(0);
    expect(heatmapIntensity(-10, domain, "diverging")).toBe(0);
    expect(heatmapIntensity(-5, domain, "diverging")).toBe(0.25);
    expect(heatmapIntensity(0, domain, "diverging")).toBe(0.5);
    expect(heatmapIntensity(5, domain, "diverging")).toBe(0.75);
    expect(heatmapIntensity(10, domain, "diverging")).toBe(1);
  });

  it("uses the domain midpoint when the domain does not cross zero", () => {
    const positive = { min: 10, max: 20 };
    expect(heatmapPivot(positive)).toBe(15);
    expect(heatmapIntensity(10, positive, "diverging")).toBe(0);
    expect(heatmapIntensity(15, positive, "diverging")).toBe(0.5);
    expect(heatmapIntensity(20, positive, "diverging")).toBe(1);

    const negative = { min: -20, max: -10 };
    expect(heatmapPivot(negative)).toBe(-15);
    expect(heatmapIntensity(-20, negative, "diverging")).toBe(0);
    expect(heatmapIntensity(-15, negative, "diverging")).toBe(0.5);
    expect(heatmapIntensity(-10, negative, "diverging")).toBe(1);
  });

  it("puts a constant domain at the middle of either scale", () => {
    const domain = { min: 5, max: 5 };
    expect(heatmapIntensity(5, domain, "sequential")).toBe(0.5);
    expect(heatmapIntensity(5, domain, "diverging")).toBe(0.5);
    expect(heatmapIntensity(4, domain, "sequential")).toBe(0.5);
  });

  it("returns null for missing values without treating them as zero", () => {
    expect(heatmapIntensity(null, sequential, "sequential")).toBeNull();
    expect(heatmapIntensity(Number.NaN, sequential, "sequential")).toBeNull();
    expect(heatmapIntensity(Number.POSITIVE_INFINITY, sequential, "diverging")).toBeNull();
  });
});

describe("heatmap cells", () => {
  it("tolerates ragged input and labels a gap as No data", () => {
    const cells = heatmapCells(["R1", "R2"], ["C1", "C2"], [[1, 2, 3], [4]], {
      width: 100,
      height: 60,
    });

    expect(cells).toHaveLength(4);
    expect(cells[0]).toMatchObject({ row: 0, column: 0, value: 1, rowLabel: "R1" });
    expect(cells[1]).toMatchObject({ row: 0, column: 1, value: 2 });
    expect(cells[3]).toMatchObject({ row: 1, column: 1, value: null, intensity: null });
    expect(cells[3].label).toBe("R2, C2: No data");
    expect(cells[0].label).toBe("R1, C1: 1");
  });

  it("never emits NaN and keeps every cell inside the box", () => {
    const cells = heatmapCells(
      ["A", "B", "C"],
      ["1", "2", "3", "4"],
      [
        [1, 2, 3, 4],
        [5, null, 6, 7],
        [8, 9, 10],
      ],
      { width: 100, height: 80, gap: 1 },
    );

    expect(cells).toHaveLength(12);
    for (const cell of cells) {
      expect(Number.isFinite(cell.x)).toBe(true);
      expect(Number.isFinite(cell.y)).toBe(true);
      expect(Number.isFinite(cell.width)).toBe(true);
      expect(Number.isFinite(cell.height)).toBe(true);
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.y).toBeGreaterThanOrEqual(0);
      expect(cell.x + cell.width).toBeLessThanOrEqual(100.001);
      expect(cell.y + cell.height).toBeLessThanOrEqual(80.001);
      expect(cell.width).toBeGreaterThanOrEqual(0);
      expect(cell.height).toBeGreaterThanOrEqual(0);
    }
  });

  it("mirrors columns in RTL and keeps rows top to bottom", () => {
    const ltr = heatmapCells(
      ["R1", "R2"],
      ["A", "B"],
      [
        [1, 2],
        [3, 4],
      ],
      {
        width: 100,
        height: 100,
        domain: { min: 1, max: 4 },
      },
    );
    const rtl = heatmapCells(
      ["R1", "R2"],
      ["A", "B"],
      [
        [1, 2],
        [3, 4],
      ],
      {
        width: 100,
        height: 100,
        domain: { min: 1, max: 4 },
        rtl: true,
      },
    );

    const a = rtl.find((cell) => cell.rowLabel === "R1" && cell.columnLabel === "A")!;
    const b = rtl.find((cell) => cell.rowLabel === "R1" && cell.columnLabel === "B")!;
    expect(a.x).toBeGreaterThan(b.x);
    expect(a.y).toBe(b.y);
    expect(a.value).toBe(1);
    expect(b.value).toBe(2);

    const ltrA = ltr.find((cell) => cell.columnLabel === "A")!;
    expect(ltrA.x).toBeLessThan(ltr.find((cell) => cell.columnLabel === "B")!.x);
  });

  it("falls back to numbered labels", () => {
    const cells = heatmapCells(["", "  "], ["", undefined as unknown as string], [[1], [2]], {
      width: 20,
      height: 20,
    });
    expect(cells[0].rowLabel).toBe("Row 1");
    expect(cells[0].columnLabel).toBe("Column 1");
    expect(cells[2].rowLabel).toBe("Row 2");
  });

  it("renders a 200 by 200 matrix without leaving the view box", () => {
    const rows = Array.from({ length: 200 }, (_, index) => `R${index + 1}`);
    const columns = Array.from({ length: 200 }, (_, index) => `C${index + 1}`);
    const values = rows.map((_, row) => columns.map((__, column) => row + column));
    const cells = heatmapCells(rows, columns, values, { width: 1000, height: 1000 });

    expect(cells).toHaveLength(40000);
    expect(cells).toHaveLength(200 * 200);
    expect(cells[0]).toMatchObject({ x: 0, y: 0, row: 0, column: 0 });
    expect(cells[cells.length - 1].x + cells[cells.length - 1].width).toBeLessThanOrEqual(1000);
    expect(
      cells.every(
        (cell) =>
          Number.isFinite(cell.x) &&
          Number.isFinite(cell.y) &&
          cell.x + cell.width <= 1000.001 &&
          cell.y + cell.height <= 1000.001,
      ),
    ).toBe(true);
  });
});

describe("heatmap preview", () => {
  it("keeps a matrix at the cap intact", () => {
    const rows = Array.from({ length: 200 }, (_, index) => `R${index + 1}`);
    const columns = Array.from({ length: 200 }, (_, index) => `C${index + 1}`);
    const values = rows.map(() => columns.map(() => 1));
    const preview = heatmapPreview(rows, columns, values, HEATMAP_MAX_CELLS);

    expect(HEATMAP_MAX_CELLS).toBe(40000);
    expect(preview.preview).toBe(false);
    expect(preview.totalCells).toBe(40000);
    expect(preview.shownCells).toBe(40000);
    expect(preview.rowIndexes).toHaveLength(200);
    expect(preview.columnIndexes).toHaveLength(200);
  });

  it("samples a 300 by 300 matrix down to the cap", () => {
    const rows = Array.from({ length: 300 }, (_, index) => `R${index + 1}`);
    const columns = Array.from({ length: 300 }, (_, index) => `C${index + 1}`);
    const values = rows.map((_, row) => columns.map((__, column) => row - column));
    const preview = heatmapPreview(rows, columns, values, 40000);

    expect(preview.preview).toBe(true);
    expect(preview.totalCells).toBe(90000);
    expect(preview.shownCells).toBeLessThanOrEqual(40000);
    expect(preview.shownCells).toBe(preview.rows.length * preview.columns.length);
    expect(preview.rows).toHaveLength(preview.rowIndexes.length);
    expect(preview.columns).toHaveLength(preview.columnIndexes.length);
    expect(preview.values).toHaveLength(preview.rows.length);
    expect(preview.values[0]).toHaveLength(preview.columns.length);
    expect(preview.rowIndexes[0]).toBe(0);
    expect(preview.rowIndexes[preview.rowIndexes.length - 1]).toBe(299);
  });

  it("handles a single dimension", () => {
    const rows = Array.from({ length: 50000 }, (_, index) => `R${index + 1}`);
    const preview = heatmapPreview(
      rows,
      ["Only"],
      rows.map((_, index) => [index]),
      40000,
    );
    expect(preview.preview).toBe(true);
    expect(preview.shownCells).toBeLessThanOrEqual(40000);
    expect(preview.columns).toEqual(["Only"]);
  });
});

describe("heatmap table", () => {
  it("caps the body at 200 rows and states the cap", () => {
    const rows = Array.from({ length: 250 }, (_, index) => `R${index + 1}`);
    const values = rows.map((_, index) => [index, null]);
    const table = heatmapTable(rows, ["A", "B"], values, {
      caption: "Grid",
      formatValue: (value) => value.toFixed(0),
    });

    expect(table.columns).toEqual(["Row", "A", "B"]);
    expect(table.rows).toHaveLength(200);
    expect(table.rows[0]).toEqual(["R1", "0", "No data"]);
    expect(table.caption).toContain("first 200 of 250 rows");
  });

  it("keeps a short table intact", () => {
    const table = heatmapTable(["A"], ["B"], [[2]], { caption: "Small" });
    expect(table.caption).toBe("Small");
    expect(table.rows).toEqual([["A", "2"]]);
  });
});

describe("heatmap ticks", () => {
  it("includes the ends and a zero crossing", () => {
    const ticks = heatmapTicks({ min: -10, max: 10 }, 5);
    expect(ticks[0]).toBe(-10);
    expect(ticks[ticks.length - 1]).toBe(10);
    expect(ticks).toContain(0);
    expect(new Set(ticks).size).toBe(ticks.length);
    expect(ticks).toEqual([...ticks].sort((a, b) => a - b));
  });

  it("returns one tick for a constant domain", () => {
    expect(heatmapTicks({ min: 5, max: 5 })).toEqual([5]);
  });

  it("sanity-checks an invalid domain and count", () => {
    expect(heatmapTicks({ min: Number.NaN, max: Number.NaN })).toEqual([0]);
    expect(heatmapTicks({ min: 0, max: 100 }, Number.NaN).length).toBeGreaterThan(1);
    expect(heatmapTicks({ min: 0, max: 100 }, 100).length).toBeLessThanOrEqual(12);
  });
});

describe("heatmap labels", () => {
  it("keeps the first and last label and drops a colliding neighbour", () => {
    const indexes = heatmapLabelIndexes(50, 5);
    expect(indexes[0]).toBe(0);
    expect(indexes[indexes.length - 1]).toBe(49);
    expect(indexes).not.toContain(45);
  });

  it("leaves a clear stride alone", () => {
    const indexes = heatmapLabelIndexes(200, 15);
    expect(indexes).toContain(180);
    expect(indexes).toContain(199);
  });

  it("shows every label when the stride is one", () => {
    expect(heatmapLabelIndexes(5, 1)).toEqual([0, 1, 2, 3, 4]);
    expect(heatmapLabelIndexes(0, 1)).toEqual([]);
  });

  it("keeps at least one stride between labels", () => {
    for (const count of [10, 24, 50, 100, 200]) {
      const stride = Math.max(1, Math.ceil(count / 12));
      const indexes = heatmapLabelIndexes(count, stride);
      for (let index = 1; index < indexes.length; index += 1) {
        expect(indexes[index] - indexes[index - 1]).toBeGreaterThanOrEqual(stride);
      }
    }
  });
});

describe("heatmap manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(heatmapChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["cell-select", "onCellSelect"],
    ]);

    const properties = AngaHeatmapChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      heatmapChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of heatmapChartManifest.props as ReadonlyArray<{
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
    const styles = AngaHeatmapChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of heatmapChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
