import { describe, expect, it } from "vite-plus/test";
import {
  DEPTH_HISTORY_LIMIT,
  depthHeatmapModel,
  depthHeatmapSummary,
  depthHeatmapTicks,
  normalizeBookHistory,
  type DepthSnapshot,
} from "../../../src/web/chart/core/depth.ts";
import { AngaDepthChart } from "../../../src/web/depth-chart/element.ts";
import { depthAsks, depthBids } from "../../fixtures/depth-chart.ts";

function snapshot(
  time: number,
  bids: [price: number, size: number][],
  asks: [price: number, size: number][],
): DepthSnapshot {
  return {
    time,
    bids: bids.map(([price, size]) => ({ price, size })),
    asks: asks.map(([price, size]) => ({ price, size })),
  };
}

const exactHistory = normalizeBookHistory([
  snapshot(
    1,
    [
      [100, 2],
      [99, 1],
    ],
    [
      [101, 3],
      [102, 4],
    ],
  ),
  snapshot(
    2,
    [
      [100, 2],
      [99, 1],
    ],
    [
      [101, 3],
      [102, 4],
    ],
  ),
]);

const oneColumn = normalizeBookHistory([
  snapshot(
    1,
    [
      [101, 2],
      [100, 3],
    ],
    [
      [102, 1],
      [103, 4],
    ],
  ),
]);

function bySide(cells: ReturnType<typeof depthHeatmapModel>["cells"], side: "bid" | "ask") {
  return cells.filter((cell) => cell.side === side).sort((a, b) => b.y - a.y);
}

describe("depth heatmap history", () => {
  it("sorts, merges duplicate times and rejects invalid times", () => {
    const merged = normalizeBookHistory([
      { time: 2, bids: [{ price: 99, size: 1 }], asks: [] },
      { time: 1, bids: [{ price: 100, size: 1 }], asks: [] },
      { time: 2, bids: [{ price: 98, size: 2 }], asks: [] },
      { time: Number.NaN, bids: [{ price: 1, size: 1 }], asks: [] },
      { time: Number.POSITIVE_INFINITY, bids: [], asks: [] },
    ]);

    expect(merged.map((item) => item.time)).toEqual([1, 2]);
    expect(merged[1].bids).toEqual([{ price: 98, size: 2 }]);
    expect(normalizeBookHistory("not a history")).toEqual([]);
    expect(normalizeBookHistory([{ time: 1, bids: "bad", asks: null }])).toEqual([
      { time: 1, bids: [], asks: [] },
    ]);
  });

  it("keeps the newest 5000 unique snapshots", () => {
    const many: DepthSnapshot[] = [];
    for (let index = 1; index <= DEPTH_HISTORY_LIMIT + 1; index += 1) {
      many.push(snapshot(index, [[100, 1]], []));
    }
    const history = normalizeBookHistory(many);
    expect(history).toHaveLength(DEPTH_HISTORY_LIMIT);
    expect(history[0].time).toBe(2);
    expect(history.at(-1)?.time).toBe(DEPTH_HISTORY_LIMIT + 1);
  });
});

describe("depth heatmap model", () => {
  it("builds exact cells for a two by two book", () => {
    const model = depthHeatmapModel(exactHistory, { width: 100, height: 120 });

    expect(model.rows).toBe(12);
    expect(model.columns).toBe(2);
    expect(model.cells).toHaveLength(8);
    expect(model.cells[0]).toMatchObject({
      timeIndex: 0,
      side: "bid",
      size: 1,
      intensity: 0.5,
      price: 99.13,
      x: 0,
      y: 110,
      width: 50,
      height: 10,
    });
    expect(model.cells[1]).toMatchObject({
      timeIndex: 0,
      side: "bid",
      size: 2,
      intensity: 1,
      price: 100.13,
      x: 0,
      y: 70,
    });
    expect(model.cells[2]).toMatchObject({
      timeIndex: 0,
      side: "ask",
      size: 3,
      intensity: 0.75,
      price: 101.13,
      x: 0,
      y: 30,
    });
    expect(model.cells[3]).toMatchObject({
      timeIndex: 0,
      side: "ask",
      size: 4,
      intensity: 1,
      price: 101.88,
      x: 0,
      y: 0,
    });
    expect(model.cells[4]).toMatchObject({ timeIndex: 1, side: "bid", x: 50, y: 110 });
    expect(model.maxBid).toBe(2);
    expect(model.maxAsk).toBe(4);
    expect(model.maxSize).toBe(4);
  });

  it("buckets nearby prices and sums their sizes", () => {
    const history = normalizeBookHistory([
      snapshot(
        1,
        [
          [100, 1],
          [100.2, 2],
        ],
        [[110, 1]],
      ),
    ]);
    const model = depthHeatmapModel(history, { width: 100, height: 120 });
    const bids = model.cells.filter((cell) => cell.side === "bid");
    expect(bids).toHaveLength(1);
    expect(bids[0].size).toBe(3);
    expect(bids[0].intensity).toBe(1);
  });

  it("separates size and cumulative modes", () => {
    const sized = depthHeatmapModel(oneColumn, { width: 100, height: 120, mode: "size" });
    const cumulative = depthHeatmapModel(oneColumn, {
      width: 100,
      height: 120,
      mode: "cumulative",
    });

    expect(bySide(sized.cells, "bid").map((cell) => cell.size)).toEqual([3, 2]);
    expect(bySide(cumulative.cells, "bid").map((cell) => cell.size)).toEqual([5, 2]);
    expect(bySide(sized.cells, "ask").map((cell) => cell.size)).toEqual([1, 4]);
    expect(bySide(cumulative.cells, "ask").map((cell) => cell.size)).toEqual([1, 5]);
  });

  it("keeps intensity inside 0..1 and splits it per side", () => {
    const model = depthHeatmapModel(oneColumn, { width: 100, height: 120 });
    expect(model.maxBid).toBe(3);
    expect(model.maxAsk).toBe(4);
    expect(bySide(model.cells, "bid")[1].intensity).toBeCloseTo(2 / 3);
    expect(bySide(model.cells, "ask")[0].intensity).toBeCloseTo(0.25);
    for (const cell of model.cells) {
      expect(Number.isFinite(cell.intensity)).toBe(true);
      expect(cell.intensity).toBeGreaterThanOrEqual(0);
      expect(cell.intensity).toBeLessThanOrEqual(1);
    }
  });

  it("places one mid point per column", () => {
    const history = normalizeBookHistory([
      snapshot(1, [[100, 1]], [[102, 1]]),
      snapshot(2, [[101, 1]], [[103, 1]]),
    ]);
    const model = depthHeatmapModel(history, { width: 100, height: 120 });
    expect(model.mids).toHaveLength(2);
    expect(model.mids.map((mid) => mid.mid)).toEqual([101, 102]);
    expect(model.mids.map((mid) => mid.x)).toEqual([25, 75]);
    expect(model.mids[0].y).toBeCloseTo(80);
    expect(model.mids[1].y).toBeCloseTo(40);
  });

  it("caps the columns to the newest history limit", () => {
    const history = normalizeBookHistory([
      snapshot(1, [[100, 1]], []),
      snapshot(2, [[100, 1]], []),
      snapshot(3, [[100, 1]], []),
      snapshot(4, [[100, 1]], []),
      snapshot(5, [[100, 1]], []),
    ]);
    const model = depthHeatmapModel(history, { historyLimit: 2 });
    expect(model.columns).toBe(2);
    expect(model.snapshots.map((item) => item.time)).toEqual([4, 5]);
  });

  it("handles an empty history", () => {
    const model = depthHeatmapModel(normalizeBookHistory([]));
    expect(model.empty).toBe(true);
    expect(model.cells).toEqual([]);
    expect(model.mids).toEqual([]);
    expect(model.columns).toBe(0);
    expect(model.maxSize).toBe(0);
    expect(depthHeatmapTicks(model).priceTicks).toEqual([]);
    expect(depthHeatmapTicks(model).timeTicks).toEqual([]);
    expect(depthHeatmapSummary(model)).toContain("No order book history");
  });

  it("keeps a crossed book finite", () => {
    const history = normalizeBookHistory([
      snapshot(1, [[105, 1]], [[104, 2]]),
      snapshot(2, [[105, 1]], [[104, 2]]),
    ]);
    const model = depthHeatmapModel(history, { width: 100, height: 120 });
    expect(model.mids[0].mid).toBe(104.5);
    expect(model.cells).toHaveLength(4);
    for (const cell of model.cells) {
      expect(Number.isFinite(cell.x)).toBe(true);
      expect(Number.isFinite(cell.y)).toBe(true);
      expect(Number.isFinite(cell.intensity)).toBe(true);
    }
  });

  it("stays bounded with 150k levels", () => {
    const bids = [];
    const asks = [];
    for (let index = 0; index < 75_000; index += 1) {
      bids.push({ price: 100 - index * 0.0001, size: 1 });
      asks.push({ price: 101 + index * 0.0001, size: 1 });
    }
    const history = normalizeBookHistory([{ time: 1, bids, asks }]);
    const model = depthHeatmapModel(history, { width: 1000, height: 220 });
    expect(model.cells.length).toBeLessThanOrEqual(model.rows * 2);
    expect(model.maxBid).toBeGreaterThan(0);
    expect(model.maxAsk).toBeGreaterThan(0);
    for (const cell of model.cells) {
      expect(Number.isFinite(cell.price)).toBe(true);
      expect(Number.isFinite(cell.size)).toBe(true);
    }
  });

  it("mirrors x in a right-to-left subtree but keeps price on y", () => {
    const ltr = depthHeatmapModel(exactHistory, { width: 100, height: 120 });
    const rtl = depthHeatmapModel(exactHistory, { width: 100, height: 120, rtl: true });

    expect(ltr.cells[0].x).toBe(0);
    expect(rtl.cells[0].x).toBe(50);
    expect(rtl.cells[0].y).toBe(ltr.cells[0].y);
    expect(ltr.mids[0].x).toBe(25);
    expect(rtl.mids[0].x).toBe(75);
    expect(rtl.mids[0].y).toBe(ltr.mids[0].y);
  });

  it("summarises the strongest level and the newest mid", () => {
    const model = depthHeatmapModel(oneColumn, { width: 100, height: 120 });
    const text = depthHeatmapSummary(model, {
      label: "Book",
      formatPrice: (value) => value.toFixed(2),
      formatSize: (value) => value.toFixed(2),
    });
    expect(text).toContain("Strongest ask 4.00 at 102.88");
    expect(text).toContain("Newest mid 101.50");
  });
});

describe("depth heatmap element", () => {
  it("keeps the hidden table on the current book", async () => {
    const element = new AngaDepthChart();
    element.heatmap = true;
    element.setBookHistory([
      snapshot(1, [[99, 1]], [[101, 1]]),
      snapshot(2, [[100, 2]], [[102, 3]]),
    ]);
    document.body.append(element);
    await element.updateComplete;

    const rows = element.shadowRoot?.querySelectorAll('[part~="table"] tbody tr') ?? [];
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("Bid");
    expect(rows[0].textContent).toContain("100.00");
    expect(rows[1].textContent).toContain("Ask");
    expect(rows[1].textContent).toContain("102.00");
    element.remove();
  });

  it("keeps the cumulative plot when heatmap is off", async () => {
    const element = new AngaDepthChart();
    element.bids = depthBids;
    element.asks = depthAsks;
    document.body.append(element);
    await element.updateComplete;

    const bidArea = element.shadowRoot?.querySelector('[part~="bid-area"]');
    const layer = element.shadowRoot?.querySelector('[part~="heatmap"]');
    expect(bidArea?.hasAttribute("hidden")).toBe(false);
    expect(layer?.hasAttribute("hidden")).toBe(true);
    element.remove();
  });

  it("appends setBook only while heatmap is on", () => {
    const element = new AngaDepthChart();
    element.heatmap = true;
    element.setBook([{ price: 100, size: 1 }], [{ price: 101, size: 1 }]);
    const first = element.getBookHistory();
    expect(first).toHaveLength(1);
    element.appendBook({ bids: [{ price: 99, size: 1 }], asks: [{ price: 102, size: 1 }] });
    expect(element.getBookHistory()).toHaveLength(2);
    expect(element.getBookHistory()[1].time).toBe(first[0].time + 1);

    const plain = new AngaDepthChart();
    plain.setBook([{ price: 100, size: 1 }], [{ price: 101, size: 1 }]);
    expect(plain.getBookHistory()).toEqual([]);
  });
});
