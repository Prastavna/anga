import { describe, expect, it } from "vite-plus/test";
import {
  footprintBarStats,
  footprintGeometry,
  footprintPriceDomain,
  footprintProfile,
  footprintTableRows,
  normalizeFootprintBars,
  type FootprintBar,
} from "../../../src/web/chart/core/footprint.ts";

const smallBar: FootprintBar = {
  time: 1_700_000_000,
  levels: [
    { price: 99, bid: 4, ask: 4 },
    { price: 100, bid: 3, ask: 5 },
    { price: 101, bid: 2, ask: 1 },
  ],
};

const bars: FootprintBar[] = [
  {
    time: 1,
    levels: [
      { price: 100, bid: 2, ask: 1 },
      { price: 101, bid: 1, ask: 2 },
    ],
  },
  {
    time: 2,
    levels: [
      { price: 100, bid: 1, ask: 1 },
      { price: 101, bid: 2, ask: 1 },
    ],
  },
  {
    time: 3,
    levels: [
      { price: 100, bid: 3, ask: 1 },
      { price: 101, bid: 1, ask: 3 },
    ],
  },
];

describe("footprint stats", () => {
  it("adds both sides and picks the point of control", () => {
    const stats = footprintBarStats(smallBar, 0.7);
    expect(stats.bidVolume).toBe(9);
    expect(stats.askVolume).toBe(10);
    expect(stats.delta).toBe(1);
    expect(stats.total).toBe(19);
    expect(stats.pocPrice).toBe(100);
    expect(stats.valueAreaPrices).toEqual([100, 99]);
  });

  it("sends a POC tie to the price nearest the mid, then the higher price", () => {
    const tied = footprintBarStats(
      {
        time: 1,
        levels: [
          { price: 99, bid: 2, ask: 3 },
          { price: 101, bid: 1, ask: 4 },
        ],
      },
      0.7,
    );
    expect(tied.pocPrice).toBe(101);

    const centred = footprintBarStats(
      {
        time: 1,
        levels: [
          { price: 99, bid: 2, ask: 3 },
          { price: 100, bid: 1, ask: 4 },
          { price: 101, bid: 1, ask: 4 },
        ],
      },
      0.7,
    );
    expect(centred.pocPrice).toBe(100);
  });

  it("grows the value area toward the larger neighbour", () => {
    const bar: FootprintBar = {
      time: 1,
      levels: [
        { price: 99, bid: 2, ask: 0 },
        { price: 100, bid: 10, ask: 10 },
        { price: 101, bid: 4, ask: 4 },
        { price: 102, bid: 2, ask: 2 },
      ],
    };
    expect(footprintBarStats(bar, 0.7).valueAreaPrices).toEqual([101, 100]);

    const wide = footprintBarStats(bar, 0.95);
    expect(wide.valueAreaPrices).toEqual([102, 101, 100, 99]);
  });

  it("drops empty levels and clamps negative volume", () => {
    const stats = footprintBarStats({
      time: 1,
      levels: [
        { price: 99, bid: 0, ask: 0 },
        { price: 100, bid: -4, ask: 3 },
        { price: Number.NaN, bid: 5, ask: 5 },
      ],
    });
    expect(stats.bidVolume).toBe(0);
    expect(stats.askVolume).toBe(3);
    expect(stats.delta).toBe(3);
    expect(stats.total).toBe(3);
    expect(stats.pocPrice).toBe(100);
    expect(stats.valueAreaPrices).toEqual([100]);

    const empty = footprintBarStats({ time: 1, levels: [] });
    expect(empty).toEqual({
      bidVolume: 0,
      askVolume: 0,
      delta: 0,
      total: 0,
      pocPrice: 0,
      valueAreaPrices: [],
    });
  });

  it("signs delta from the ask side", () => {
    expect(footprintBarStats({ time: 1, levels: [{ price: 100, bid: 1, ask: 5 }] }).delta).toBe(4);
    expect(footprintBarStats({ time: 1, levels: [{ price: 100, bid: 5, ask: 1 }] }).delta).toBe(-4);
    expect(footprintBarStats({ time: 1, levels: [{ price: 100, bid: 2, ask: 2 }] }).delta).toBe(0);
  });
});

describe("footprint normalisation", () => {
  it("merges duplicate times and prices and sorts the result", () => {
    const normalized = normalizeFootprintBars([
      {
        time: 2,
        levels: [
          { price: 100, bid: 1, ask: 2 },
          { price: 100, bid: 2, ask: 0 },
        ],
      },
      {
        time: 1,
        levels: [
          { price: 101, bid: 1, ask: 1 },
          { price: Number.NaN, bid: 1, ask: 1 },
        ],
      },
      {
        time: 2,
        levels: [
          { price: 99, bid: 0, ask: 0 },
          { price: 101, bid: 3, ask: 0 },
        ],
      },
      { time: Number.NaN, levels: [{ price: 100, bid: 1, ask: 1 }] },
    ]);

    expect(normalized.map((bar) => bar.time)).toEqual([1, 2]);
    expect(normalized[0].levels).toEqual([{ price: 101, bid: 1, ask: 1, total: 2, delta: 0 }]);
    expect(normalized[1].levels).toEqual([
      { price: 101, bid: 3, ask: 0, total: 3, delta: -3 },
      { price: 100, bid: 3, ask: 2, total: 5, delta: -1 },
    ]);
  });

  it("keeps empty bars and drops non-finite times", () => {
    const normalized = normalizeFootprintBars([
      { time: 1, levels: [] },
      { time: Number.POSITIVE_INFINITY, levels: [{ price: 100, bid: 1 }] },
      { time: Number.NaN, levels: [{ price: 100, bid: 1 }] },
    ]);
    expect(normalized).toEqual([{ time: 1, levels: [] }]);
  });

  it("builds a sorted total profile and a finite price domain", () => {
    const profile = footprintProfile(bars);
    expect(profile.map((entry) => entry.price)).toEqual([101, 100]);
    expect(profile[0]).toEqual({ price: 101, bid: 4, ask: 6, total: 10 });
    expect(profile[1]).toEqual({ price: 100, bid: 6, ask: 3, total: 9 });
    expect(footprintPriceDomain(bars)).toEqual({ min: 100, max: 101 });
    expect(footprintPriceDomain([])).toEqual({ min: 0, max: 0 });
  });
});

describe("footprint geometry", () => {
  it("keeps every cell inside the plot and the profile inside the chart", () => {
    const geometry = footprintGeometry(bars, 800, 300);
    expect(geometry.width).toBe(800);
    expect(geometry.height).toBe(300);
    expect(geometry.plot.width).toBeGreaterThan(0);
    expect(geometry.plot.height).toBeGreaterThan(0);
    expect(geometry.bars).toHaveLength(3);
    expect(geometry.cells).toHaveLength(6);
    expect(geometry.priceRows).toEqual([101, 100]);
    expect(geometry.slotWidth).toBeCloseTo(200);
    expect(geometry.barWidth).toBeCloseTo(199);
    expect(geometry.priceToY(101)).toBeCloseTo(78);
    expect(geometry.priceToY(100)).toBeCloseTo(222);

    for (const cell of geometry.cells) {
      expect(Number.isFinite(cell.x)).toBe(true);
      expect(Number.isFinite(cell.y)).toBe(true);
      expect(cell.x).toBeGreaterThanOrEqual(geometry.plot.x - 1e-9);
      expect(cell.x + cell.width).toBeLessThanOrEqual(geometry.plot.x + geometry.plot.width + 1e-9);
      expect(cell.y).toBeGreaterThanOrEqual(geometry.plot.y - 1e-9);
      expect(cell.y + cell.height).toBeLessThanOrEqual(
        geometry.plot.y + geometry.plot.height + 1e-9,
      );
      expect(Number.isFinite(cell.bidLabel.x)).toBe(true);
      expect(Number.isFinite(cell.askLabel.x)).toBe(true);
      expect(Number.isFinite(cell.label.y)).toBe(true);
    }

    for (const entry of geometry.profile) {
      expect(entry.width).toBeGreaterThanOrEqual(0);
      expect(entry.x).toBeGreaterThanOrEqual(-1e-9);
      expect(entry.x + entry.width).toBeLessThanOrEqual(800 + 1e-9);
      // The profile is right-aligned against the outer pad.
      expect(entry.x + entry.width).toBeCloseTo(792);
    }

    expect(geometry.priceTicks.length).toBeGreaterThan(0);
    expect(geometry.timeTicks).toHaveLength(3);
    expect(geometry.maxSideVolume).toBe(3);
    expect(geometry.maxAbsDelta).toBe(2);
  });

  it("caps the drawn bars at 120", () => {
    const many: FootprintBar[] = Array.from({ length: 150 }, (_, index) => ({
      time: index,
      levels: [{ price: 100 + index, bid: 1, ask: index % 2 }],
    }));
    expect(footprintGeometry(many, 1000, 300).bars).toHaveLength(120);
    expect(footprintGeometry(many, 1000, 300, { maxBars: 50 }).bars).toHaveLength(50);
    expect(footprintGeometry(many, 1000, 300, { maxBars: 0 }).bars).toHaveLength(120);
  });

  it("mirrors every x for a right-to-left subtree and keeps y", () => {
    const ltr = footprintGeometry(bars, 800, 300);
    const rtl = footprintGeometry(bars, 800, 300, { rtl: true });
    expect(rtl.rtl).toBe(true);
    expect(rtl.plot.x).toBeCloseTo(800 - (ltr.plot.x + ltr.plot.width));
    expect(rtl.plot.y).toBe(ltr.plot.y);
    expect(rtl.bars[0].x).toBeCloseTo(800 - (ltr.bars[0].x + ltr.bars[0].width));
    expect(rtl.bars[2].x).toBeCloseTo(800 - (ltr.bars[2].x + ltr.bars[2].width));
    expect(rtl.priceToY(101)).toBeCloseTo(ltr.priceToY(101));
    expect(rtl.priceToY(100)).toBeCloseTo(ltr.priceToY(100));
    expect(rtl.cells[0].bidLabel.x).toBeCloseTo(800 - ltr.cells[0].bidLabel.x);
    expect(rtl.cells[0].askLabel.x).toBeCloseTo(800 - ltr.cells[0].askLabel.x);
    expect(rtl.cells[0].bidLabel.anchor).toBe("end");
    expect(rtl.cells[0].askLabel.anchor).toBe("start");
    expect(rtl.timeTicks[0].x).toBeCloseTo(800 - ltr.timeTicks[0].x);
    expect(rtl.profile[0].x).toBeCloseTo(800 - (ltr.profile[0].x + ltr.profile[0].width));
  });

  it("returns finite geometry for empty and invalid data", () => {
    const empty = footprintGeometry([], 640, 240);
    expect(empty.bars).toHaveLength(0);
    expect(empty.cells).toHaveLength(0);
    expect(Number.isFinite(empty.plot.x)).toBe(true);
    expect(Number.isFinite(empty.plot.width)).toBe(true);
    expect(Number.isFinite(empty.priceToY(100))).toBe(true);
    expect(empty.rowIndex(100)).toBe(-1);
    expect(empty.priceAtRow(0)).toBe(0);

    const messy = footprintGeometry(
      [
        { time: 1, levels: [{ price: Number.NaN, bid: 1 }] },
        { time: 2, levels: [{ price: 100, bid: Number.POSITIVE_INFINITY, ask: 2 }] },
        { time: 3, levels: [{ price: 101, bid: -3, ask: -3 }] },
      ],
      400,
      200,
    );
    expect(messy.bars).toHaveLength(3);
    expect(messy.cells).toHaveLength(1);
    expect(messy.cells[0].price).toBe(100);
    expect(messy.cells[0].bid).toBe(0);
    expect(messy.cells[0].ask).toBe(2);
    for (const cell of messy.cells) {
      expect(Number.isFinite(cell.x)).toBe(true);
      expect(Number.isFinite(cell.y)).toBe(true);
      expect(Number.isFinite(cell.label.x)).toBe(true);
    }

    const huge = footprintGeometry(
      [
        {
          time: 1,
          levels: [{ price: 100, bid: Number.MAX_VALUE, ask: Number.MAX_VALUE }],
        },
        {
          time: 2,
          levels: [{ price: 100, bid: Number.MAX_VALUE, ask: Number.MAX_VALUE }],
        },
      ],
      400,
      200,
    );
    expect(huge.cells).toHaveLength(2);
    for (const entry of huge.profile) {
      expect(Number.isFinite(entry.x)).toBe(true);
      expect(Number.isFinite(entry.width)).toBe(true);
    }
    for (const cell of huge.cells) {
      expect(Number.isFinite(cell.x)).toBe(true);
      expect(Number.isFinite(cell.width)).toBe(true);
      expect(Number.isFinite(cell.label.x)).toBe(true);
    }
  });
});

describe("footprint table rows", () => {
  it("lists time, price, bid, ask and total in reading order", () => {
    const rows = footprintTableRows(bars);
    expect(rows).toHaveLength(6);
    expect(rows.map((row) => [row.time, row.price])).toEqual([
      [1, 101],
      [1, 100],
      [2, 101],
      [2, 100],
      [3, 101],
      [3, 100],
    ]);
    expect(rows[0]).toEqual({ time: 1, price: 101, bid: 1, ask: 2, total: 3 });
  });

  it("keeps the newest rows inside the caps", () => {
    expect(footprintTableRows(bars, { maxRows: 2 })).toEqual([
      { time: 3, price: 101, bid: 1, ask: 3, total: 4 },
      { time: 3, price: 100, bid: 3, ask: 1, total: 4 },
    ]);
    expect(footprintTableRows(bars, { maxBars: 1 })).toHaveLength(2);
    expect(footprintTableRows(bars, { maxRows: 0 })).toHaveLength(6);
  });
});

describe("footprint scale limits", () => {
  it("handles 150000 levels without spreading the array", () => {
    const levels = Array.from({ length: 150_000 }, (_, index) => ({
      price: index,
      bid: (index % 7) + 1,
      ask: (index % 5) + 1,
    }));
    const bar: FootprintBar = { time: 1, levels };

    const normalized = normalizeFootprintBars([bar]);
    expect(normalized).toHaveLength(1);
    expect(normalized[0].levels).toHaveLength(150_000);

    const stats = footprintBarStats(bar, 0.7);
    expect(stats.total).toBeGreaterThan(0);
    expect(stats.valueAreaPrices.length).toBeGreaterThan(0);
    expect(stats.valueAreaPrices.length).toBeLessThanOrEqual(150_000);
    expect(Number.isFinite(stats.pocPrice)).toBe(true);

    const profile = footprintProfile([bar]);
    expect(profile).toHaveLength(150_000);
    expect(profile[0].price).toBe(149_999);
    expect(footprintPriceDomain([bar])).toEqual({ min: 0, max: 149_999 });
    expect(footprintTableRows([bar], { maxRows: 200 })).toHaveLength(200);
  });
});
