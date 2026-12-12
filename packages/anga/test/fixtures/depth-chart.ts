/**
 * Deterministic depth levels for tests and the SSR gate.
 *
 * The book is four levels per side around a mid of 100.5, so the spread is
 * exactly 1 and both sides have a stable total.
 */
import type { DepthLevel } from "../../src/web/chart/core/types.ts";

export const depthBids: DepthLevel[] = [
  { price: 100, size: 2 },
  { price: 99.5, size: 3 },
  { price: 99, size: 5 },
  { price: 98.5, size: 1 },
];

export const depthAsks: DepthLevel[] = [
  { price: 101, size: 1.5 },
  { price: 101.5, size: 2.5 },
  { price: 102, size: 4 },
  { price: 102.5, size: 2 },
];

export const depthChartFixture: Record<string, unknown> = {
  bids: depthBids,
  asks: depthAsks,
  midPrice: 100.5,
  pricePrecision: 2,
  quantityPrecision: 3,
  showSpread: true,
  maxLevels: 0,
  summaryLevels: 5,
  label: "Order book depth",
  height: 220,
  live: false,
  loading: false,
  error: "",
  emptyText: "No order book data",
};
