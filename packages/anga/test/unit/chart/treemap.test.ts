import { describe, expect, it } from "vite-plus/test";
import {
  TREEMAP_DEFAULT_PADDING,
  TREEMAP_TABLE_LIMIT,
  mirrorTreemap,
  normalizeTreemap,
  squarify,
  treemapLayout,
  treemapLeaves,
  treemapSummary,
  treemapTable,
  type TreemapLayoutNode,
  type TreemapRect,
} from "../../../src/web/chart/core/treemap.ts";
import { AngaTreemapChart } from "../../../src/web/treemap-chart/element.ts";
import { treemapChartManifest } from "../../../src/web/treemap-chart/manifest.ts";

function area(rect: TreemapRect): number {
  return rect.width * rect.height;
}

function totalArea(rects: readonly TreemapRect[]): number {
  return rects.reduce((sum, rect) => sum + area(rect), 0);
}

function overlaps(a: TreemapRect, b: TreemapRect): boolean {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return width > 0.01 && height > 0.01;
}

function siblings(layout: readonly TreemapLayoutNode[]): TreemapLayoutNode[][] {
  const groups = new Map<string, TreemapLayoutNode[]>();
  for (const node of layout) {
    const key = node.parentId ?? "root";
    const group = groups.get(key);
    if (group) group.push(node);
    else groups.set(key, [node]);
  }
  return [...groups.values()];
}

describe("treemap squarify", () => {
  it("tiles a box for one, two, five and fifty items", () => {
    for (const count of [1, 2, 5, 50]) {
      const items = Array.from({ length: count }, (_, index) => ({ value: index + 1 }));
      const rects = squarify(items, 0, 0, 400, 300);

      expect(rects, `${count} items`).toHaveLength(count);
      expect(totalArea(rects) / 120_000, `${count} area`).toBeCloseTo(1, 9);
      for (const rect of rects) {
        expect(Number.isFinite(rect.x)).toBe(true);
        expect(Number.isFinite(rect.y)).toBe(true);
        expect(rect.x).toBeGreaterThanOrEqual(-1e-9);
        expect(rect.y).toBeGreaterThanOrEqual(-1e-9);
        expect(rect.x + rect.width).toBeLessThanOrEqual(400 + 1e-6);
        expect(rect.y + rect.height).toBeLessThanOrEqual(300 + 1e-6);
        expect(area(rect)).toBeGreaterThan(0);
      }
    }
  });

  it("gives one item the whole box", () => {
    const [rect] = squarify([{ value: 7 }], 10, 20, 100, 50);
    expect(rect).toMatchObject({ x: 10, y: 20, width: 100, height: 50 });
  });

  it("keeps equal values equal", () => {
    const rects = squarify(
      Array.from({ length: 4 }, () => ({ value: 1 })),
      0,
      0,
      100,
      100,
    );
    for (const rect of rects) expect(area(rect) / 2500).toBeCloseTo(1, 9);
  });

  it("stays finite for an extreme ratio", () => {
    const rects = squarify([{ value: 1 }, { value: 1e9 }, { value: 2 }], 0, 0, 500, 200);
    expect(totalArea(rects) / 100_000).toBeCloseTo(1, 9);
    for (const rect of rects) {
      expect(Number.isFinite(rect.x + rect.y + rect.width + rect.height)).toBe(true);
    }
  });

  it("returns an empty array for empty input", () => {
    expect(squarify([], 0, 0, 100, 100)).toEqual([]);
    expect(squarify(undefined, 0, 0, 100, 100)).toEqual([]);
  });

  it("returns zero-sized rectangles for a zero total or zero box", () => {
    for (const rects of [
      squarify([{ value: 0 }, { value: 0 }], 5, 6, 100, 100),
      squarify([{ value: 1 }], 5, 6, 0, 100),
    ]) {
      expect(rects.every((rect) => rect.width === 0 && rect.height === 0)).toBe(true);
      expect(rects.every((rect) => Number.isFinite(rect.x))).toBe(true);
    }
  });
});

describe("treemap normalization", () => {
  it("sums nested children and records the path", () => {
    const tree = normalizeTreemap([
      {
        id: "a",
        label: "Alpha",
        children: [
          { label: "One", value: 2 },
          { label: "Two", value: 3 },
        ],
      },
      { id: "b", label: "Beta", children: [] },
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({ id: "a", label: "Alpha", value: 5, depth: 1 });
    expect(tree[0].path).toEqual(["Alpha"]);
    expect(tree[0].children).toHaveLength(2);
    expect(tree[0].children[0].path).toEqual(["Alpha", "One"]);
    expect(tree[0].children[0].parentId).toBe("a");
    expect(tree[0].children[0].depth).toBe(2);
  });

  it("lets a parent value win over the child sum", () => {
    const tree = normalizeTreemap([
      {
        label: "Parent",
        value: 100,
        children: [
          { label: "A", value: 30 },
          { label: "B", value: 30 },
        ],
      },
    ]);
    expect(tree[0].value).toBe(100);
    expect(tree[0].children.map((child) => child.value)).toEqual([30, 30]);
  });

  it("drops negative, zero and non-finite leaves", () => {
    const tree = normalizeTreemap([
      {
        label: "Parent",
        children: [
          { label: "Negative", value: -2 },
          { label: "Zero", value: 0 },
          { label: "NaN", value: Number.NaN },
          { label: "Infinite", value: Number.POSITIVE_INFINITY },
          { label: "Kept", value: 4 },
        ],
      },
      { label: "Empty", children: [] },
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0].children.map((child) => child.label)).toEqual(["Kept"]);
    expect(tree[0].value).toBe(4);
  });

  it("builds stable path ids and suffixes duplicates", () => {
    const first = normalizeTreemap([
      { label: "Revenue", children: [{ label: "Online", value: 1 }] },
      { label: "Revenue", value: 1 },
    ]);
    const second = normalizeTreemap([
      { label: "Revenue", children: [{ label: "Online", value: 1 }] },
      { label: "Revenue", value: 1 },
    ]);

    expect(first.map((node) => node.id)).toEqual(["revenue", "revenue-2"]);
    expect(first[0].children[0].id).toBe("revenue/online");
    expect(second).toEqual(first);
  });

  it("cycles series tones and passes them to children", () => {
    const tree = normalizeTreemap([
      { label: "One", children: [{ label: "Child", value: 1 }] },
      { label: "Two", value: 1, tone: "danger" },
      { label: "Three", value: 1 },
    ]);
    expect(tree[0].tone).toBe("series-1");
    expect(tree[0].children[0].tone).toBe("series-1");
    expect(tree[1].tone).toBe("danger");
    expect(tree[2].tone).toBe("series-3");
  });
});

describe("treemap layout", () => {
  const nested = [
    {
      id: "sales",
      label: "Sales",
      children: [
        { id: "online", label: "Online", value: 40 },
        { id: "stores", label: "Stores", value: 60 },
      ],
    },
    {
      id: "ops",
      label: "Operations",
      children: [
        { id: "cloud", label: "Cloud", value: 30 },
        { id: "office", label: "Office", value: 10 },
      ],
    },
  ];

  it("caps the visible depth", () => {
    const shallow = treemapLayout(nested, 300, 200, { depth: 1 });
    expect(shallow).toHaveLength(2);
    expect(shallow.every((node) => node.depth === 1)).toBe(true);
    expect(treemapLeaves(shallow).map((node) => node.label)).toEqual(["Sales", "Operations"]);

    const deep = treemapLayout(nested, 300, 200, { depth: 2 });
    expect(deep.filter((node) => node.depth === 1)).toHaveLength(2);
    expect(deep.filter((node) => node.depth === 2)).toHaveLength(4);
    expect(treemapLeaves(deep).map((node) => node.label)).toEqual([
      "Online",
      "Stores",
      "Cloud",
      "Office",
    ]);
  });

  it("lays out three levels", () => {
    const data = [
      {
        label: "A",
        children: [
          {
            label: "B",
            children: [
              { label: "C", value: 1 },
              { label: "D", value: 1 },
            ],
          },
        ],
      },
    ];
    const layout = treemapLayout(data, 400, 300, { depth: 3, padding: 2 });
    expect(layout.map((node) => node.depth)).toEqual([1, 2, 3, 3]);
    expect(treemapLeaves(layout).map((node) => node.label)).toEqual(["C", "D"]);
  });

  it("applies padding inside each parent", () => {
    const padding = 6;
    const layout = treemapLayout(nested, 400, 300, { depth: 2, padding });
    const parent = layout.find((node) => node.id === "sales");
    expect(parent).toBeTruthy();
    if (!parent) return;
    expect(parent.x).toBeCloseTo(padding);
    expect(parent.y).toBeCloseTo(padding);

    const children = layout.filter((node) => node.parentId === "sales");
    expect(children.length).toBe(2);
    for (const child of children) {
      expect(child.x).toBeGreaterThanOrEqual(parent.x + padding - 1e-6);
      expect(child.y).toBeGreaterThanOrEqual(parent.y + padding - 1e-6);
      expect(child.x + child.width).toBeLessThanOrEqual(parent.x + parent.width - padding + 1e-6);
      expect(child.y + child.height).toBeLessThanOrEqual(parent.y + parent.height - padding + 1e-6);
    }
  });

  it("never overlaps siblings", () => {
    const layout = treemapLayout(nested, 640, 320, { depth: 2 });
    for (const group of siblings(layout)) {
      for (let left = 0; left < group.length; left += 1) {
        for (let right = left + 1; right < group.length; right += 1) {
          expect(
            overlaps(group[left], group[right]),
            `${group[left].label}/${group[right].label}`,
          ).toBe(false);
        }
      }
    }
  });

  it("skips rectangles below one pixel", () => {
    const data = [
      { label: "Large A", value: 1000 },
      { label: "Large B", value: 1000 },
      ...Array.from({ length: 500 }, (_, index) => ({
        label: `Tiny ${index + 1}`,
        value: 0.01,
      })),
    ];
    const layout = treemapLayout(data, 120, 80, { depth: 1, padding: 0 });
    expect(layout.length).toBeGreaterThan(0);
    expect(layout.length).toBeLessThan(data.length);
    for (const node of layout) {
      expect(node.width).toBeGreaterThanOrEqual(1);
      expect(node.height).toBeGreaterThanOrEqual(1);
    }
  });

  it("keeps the leaf order aligned with the table", () => {
    const layout = treemapLayout(nested, 500, 300, { depth: 2 });
    const leaves = treemapLeaves(layout);
    const table = treemapTable(nested, { depth: 2 });
    expect(leaves.map((node) => node.path.join(" / "))).toEqual(table.rows.map((row) => row.label));
  });

  it("uses a default padding of two pixels", () => {
    const layout = treemapLayout(nested, 300, 200, { depth: 1 });
    expect(layout[0].x).toBeCloseTo(TREEMAP_DEFAULT_PADDING);
    expect(layout[0].y).toBeCloseTo(TREEMAP_DEFAULT_PADDING);
  });

  it("mirrors x for RTL without changing the maths", () => {
    const layout = treemapLayout(nested, 300, 200, { depth: 2 });
    const mirrored = mirrorTreemap(layout, 300);
    const fresh = treemapLayout(nested, 300, 200, { depth: 2 });

    expect(layout).toEqual(fresh);
    expect(mirrored.map((node) => node.id)).toEqual(layout.map((node) => node.id));
    for (let index = 0; index < layout.length; index += 1) {
      expect(mirrored[index].x).toBeCloseTo(300 - layout[index].x - layout[index].width);
      expect(area(mirrored[index])).toBeCloseTo(area(layout[index]));
    }
  });

  it("handles five thousand nodes without a stack overflow", () => {
    const data = Array.from({ length: 5000 }, (_, index) => ({
      label: `Leaf ${index + 1}`,
      value: index + 1,
    }));
    const layout = treemapLayout(data, 800, 500, { depth: 1 });
    expect(layout.length).toBeGreaterThan(0);
    expect(layout.length).toBeLessThanOrEqual(5000);
    expect(layout.every((node) => Number.isFinite(area(node)))).toBe(true);
    expect(treemapLeaves(layout)).toHaveLength(layout.length);

    const table = treemapTable(data, { depth: 1 });
    expect(table.rows).toHaveLength(TREEMAP_TABLE_LIMIT);
    expect(table.caption).toContain("5000");
  });
});

describe("treemap table and summary", () => {
  const data = [
    { label: "Alpha", value: 30 },
    { label: "Beta", value: 50 },
    { label: "Gamma", value: 20 },
  ];

  it("caps the table at two hundred rows and states the cap", () => {
    const wide = Array.from({ length: 250 }, (_, index) => ({
      label: `Node ${index + 1}`,
      value: 1,
    }));
    const table = treemapTable(wide, { caption: "Wide", depth: 1 });
    expect(table.rows).toHaveLength(TREEMAP_TABLE_LIMIT);
    expect(table.columns).toEqual(["Node", "Value", "Share"]);
    expect(table.caption).toContain("Showing the first 200 of 250 tiles");
  });

  it("computes total, leaf count and the largest leaf", () => {
    const summary = treemapSummary(data, { depth: 1 });
    expect(summary.total).toBe(100);
    expect(summary.leaves).toBe(3);
    expect(summary.largest).toMatchObject({
      id: "beta",
      label: "Beta",
      value: 50,
      share: 0.5,
      path: ["Beta"],
    });
  });

  it("returns an empty summary for no positive values", () => {
    const summary = treemapSummary([
      { label: "Zero", value: 0 },
      { label: "Negative", value: -1 },
    ]);
    expect(summary.total).toBe(0);
    expect(summary.leaves).toBe(0);
    expect(summary.largest).toBeNull();
  });
});

describe("treemap manifest", () => {
  it("keeps the public events and property metadata aligned", () => {
    expect(treemapChartManifest.events.map((event) => [event.name, event.react])).toEqual([
      ["node-select", "onNodeSelect"],
    ]);

    const properties = AngaTreemapChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: unknown }
    >;
    expect(Object.keys(properties).sort()).toEqual(
      treemapChartManifest.props.map((prop) => prop.name).sort(),
    );

    for (const prop of treemapChartManifest.props as ReadonlyArray<{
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
    const styles = AngaTreemapChart.styles as unknown as
      | { cssText: string }
      | Array<{ cssText: string }>;
    const list = Array.isArray(styles) ? styles : [styles];
    const text = list.map((style) => style.cssText).join("\n");
    for (const token of treemapChartManifest.tokens) {
      expect(text, token.name).toContain(token.name);
    }
  });
});
