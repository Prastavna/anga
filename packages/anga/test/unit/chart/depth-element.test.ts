import { describe, expect, it } from "vite-plus/test";
import {
  DEPTH_CHART_WIDTH,
  depthChartGeometry,
  depthTableRows,
  nearestDepthHit,
} from "../../../src/web/depth-chart/element.ts";
import { normalizeDepth } from "../../../src/web/chart/core/depth.ts";
import { depthAsks, depthBids } from "../../fixtures/depth-chart.ts";

const model = normalizeDepth(depthBids, depthAsks, { midPrice: 100.5, maxLevels: 4 });
const geometry = depthChartGeometry(model, DEPTH_CHART_WIDTH, 220);

describe("depth chart geometry", () => {
  it("orders bids left to right and asks left to right", () => {
    expect(model.bids.map((level) => level.price)).toEqual([100, 99.5, 99, 98.5]);
    expect(geometry.bidPoints).toHaveLength(4);
    expect(geometry.askPoints).toHaveLength(4);

    expect(geometry.bidPoints[0].x).toBeCloseTo(0);
    expect(geometry.bidPoints.at(-1)!.x).toBeCloseTo(375);
    expect(geometry.bidPoints[0].y).toBeCloseTo(0);
    expect(geometry.bidPoints[0].y).toBeLessThan(geometry.bidPoints.at(-1)!.y);

    expect(geometry.askPoints[0].x).toBeCloseTo(625);
    expect(geometry.askPoints.at(-1)!.x).toBeCloseTo(1000);
    expect(geometry.askPoints[0].y).toBeGreaterThan(geometry.askPoints.at(-1)!.y);
  });

  it("shares one cumulative scale and places the mid at the spread", () => {
    expect(geometry.cumulativeMax).toBe(11);
    expect(geometry.bidPoints[0].y).toBeCloseTo(0);
    expect(geometry.bidPoints.at(-1)!.y).toBeCloseTo(220 - (2 / 11) * 220);
    expect(geometry.askPoints.at(-1)!.y).toBeCloseTo(220 - (10 / 11) * 220);
    expect(geometry.midX).toBeCloseTo(500);
    expect(geometry.midX).toBeGreaterThan(geometry.bidPoints.at(-1)!.x);
    expect(geometry.midX).toBeLessThan(geometry.askPoints[0].x);
  });

  it("builds step lines and closed areas", () => {
    expect(geometry.bidLine).toContain("H");
    expect(geometry.bidLine).toContain("V");
    expect(geometry.bidLine).not.toBe(geometry.askLine);
    expect(geometry.bidArea.endsWith("Z")).toBe(true);
    expect(geometry.askArea.endsWith("Z")).toBe(true);
    expect(geometry.bidArea).not.toBe(geometry.bidLine);
    expect(geometry.priceTicks.length).toBeGreaterThan(1);
    expect(geometry.quantityTicks.length).toBeGreaterThan(1);
  });

  it("maps prices and quantities through the same geometry", () => {
    expect(geometry.priceToX(model.priceMin)).toBeCloseTo(0);
    expect(geometry.priceToX(model.priceMax)).toBeCloseTo(1000);
    expect(geometry.cumulativeToY(0)).toBeCloseTo(220);
    expect(geometry.cumulativeToY(model.cumulativeMax)).toBeCloseTo(0);
  });

  it("mirrors every x for a right-to-left subtree", () => {
    const rtl = depthChartGeometry(model, DEPTH_CHART_WIDTH, 220, true);
    expect(rtl.rtl).toBe(true);
    expect(rtl.priceToX(model.priceMin)).toBeCloseTo(1000);
    expect(rtl.priceToX(model.priceMax)).toBeCloseTo(0);
    expect(rtl.priceToX(model.mid)).toBeCloseTo(500);
    expect(rtl.midX).toBeCloseTo(500);
    expect(rtl.bidPoints[0].x).toBeCloseTo(1000);
    expect(rtl.bidPoints.at(-1)!.x).toBeCloseTo(625);
    expect(rtl.askPoints[0].x).toBeCloseTo(375);
    expect(rtl.askPoints.at(-1)!.x).toBeCloseTo(0);
    expect(rtl.bidLine).not.toBe(geometry.bidLine);
    expect(rtl.bidLine.startsWith("M1000,")).toBe(true);
    expect(rtl.askLine.startsWith("M375,")).toBe(true);
  });

  it("keeps the mid inside the plot for a crossed book", () => {
    const crossed = normalizeDepth([{ price: 106, size: 1 }], [{ price: 104, size: 2 }]);
    const crossedGeometry = depthChartGeometry(crossed, 1000, 220);
    expect(crossed.crossed).toBe(true);
    expect(crossed.spread).toBeLessThan(0);
    expect(crossedGeometry.midX).toBeCloseTo(500);
    expect(crossedGeometry.bidLine).not.toContain("NaN");
    expect(crossedGeometry.askLine).not.toContain("NaN");
  });

  it("renders empty, duplicate, zero and invalid levels without NaN", () => {
    const emptyGeometry = depthChartGeometry(normalizeDepth([], []), 1000, 220);
    expect(emptyGeometry.bidLine).toBe("");
    expect(emptyGeometry.askLine).toBe("");
    expect(emptyGeometry.bidArea).toBe("");
    expect(emptyGeometry.askArea).toBe("");
    expect(Number.isFinite(emptyGeometry.midX)).toBe(true);
    expect(emptyGeometry.priceToX(0)).not.toBeNaN();

    const duplicates = normalizeDepth(
      [
        { price: 100, size: 1 },
        { price: 100, size: 2 },
      ],
      [],
    );
    expect(duplicates.bids.map((level) => level.cumulative)).toEqual([1, 3]);
    const duplicateGeometry = depthChartGeometry(duplicates, 1000, 220);
    expect(duplicateGeometry.bidPoints[0].x).toBe(duplicateGeometry.bidPoints[1].x);
    expect(duplicateGeometry.bidLine).not.toContain("NaN");
    expect(nearestDepthHit(duplicates, 100)).toEqual({
      side: "bid",
      price: 100,
      size: 2,
      cumulative: 3,
      share: 1,
    });

    const messy = normalizeDepth(
      [
        { price: 100, size: 0 },
        { price: 99, size: -5 },
        { price: Number.NaN, size: 3 },
      ],
      [{ price: Number.POSITIVE_INFINITY, size: 1 }],
    );
    expect(messy.bids.map((level) => level.size)).toEqual([0, 0]);
    expect(messy.totalBid).toBe(0);
    expect(messy.totalAsk).toBe(0);
    expect(messy.asks).toHaveLength(0);
    const messyGeometry = depthChartGeometry(messy, 1000, 220);
    expect(messyGeometry.bidLine).not.toContain("NaN");
    expect(messyGeometry.askLine).toBe("");
    expect(nearestDepthHit(messy, 100)).toEqual({
      side: "bid",
      price: 100,
      size: 0,
      cumulative: 0,
      share: 0,
    });

    const negativePrice = normalizeDepth(
      [
        { price: -1, size: 1 },
        { price: 100, size: 1 },
      ],
      [],
    );
    expect(negativePrice.bids.map((level) => level.price)).toEqual([100]);
  });
});

describe("depth chart table rows", () => {
  it("interleaves the nearest levels per side", () => {
    const rows = depthTableRows(model, 2);
    expect(rows).toHaveLength(4);
    expect(rows.map((row) => [row.side, row.price])).toEqual([
      ["bid", 100],
      ["ask", 101],
      ["bid", 99.5],
      ["ask", 101.5],
    ]);
  });

  it("defaults to five levels per side", () => {
    const deep = normalizeDepth(
      Array.from({ length: 7 }, (_, index) => ({ price: 100 - index, size: 1 })),
      Array.from({ length: 7 }, (_, index) => ({ price: 101 + index, size: 1 })),
    );
    expect(depthTableRows(deep)).toHaveLength(10);
    expect(depthTableRows(deep, -1)).toHaveLength(14);
    expect(depthTableRows(deep, Number.NaN)).toHaveLength(14);
    expect(depthTableRows(deep, Number.POSITIVE_INFINITY)).toHaveLength(14);
  });

  it("keeps every level when the cap is zero", () => {
    expect(depthTableRows(model, 0)).toHaveLength(8);
  });

  it("handles a one-sided book", () => {
    const oneSided = normalizeDepth(depthBids, []);
    expect(depthTableRows(oneSided, 2)).toEqual([
      { side: "bid", price: 100, size: 2, cumulative: 2 },
      { side: "bid", price: 99.5, size: 3, cumulative: 5 },
    ]);
  });
});

describe("depth chart hit testing", () => {
  it("snaps to the nearest price and reports the side share", () => {
    const ask = nearestDepthHit(model, 100.95);
    expect(ask).toEqual({
      side: "ask",
      price: 101,
      size: 1.5,
      cumulative: 1.5,
      share: 0.15,
    });

    const bid = nearestDepthHit(model, 99.4);
    expect(bid).toEqual({
      side: "bid",
      price: 99.5,
      size: 3,
      cumulative: 5,
      share: 5 / 11,
    });
  });

  it("keeps a tie on the bid side and returns null for an empty book", () => {
    const ties = normalizeDepth(
      [
        { price: 100, size: 1 },
        { price: 98, size: 1 },
      ],
      [
        { price: 100, size: 1 },
        { price: 102, size: 1 },
      ],
    );
    expect(nearestDepthHit(ties, 100)?.side).toBe("bid");
    expect(nearestDepthHit(normalizeDepth([], []), 100)).toBeNull();
  });
});
