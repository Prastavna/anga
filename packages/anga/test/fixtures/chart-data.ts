/**
 * Deterministic chart data for tests and visual fixtures.
 *
 * Never use Math.random() in a test. A fixed seed keeps unit values, screenshot
 * baselines and streaming traces identical on every run.
 */

import type {
  Candle,
  DepthLevel,
  PieSlice,
  ScatterPoint,
  TimeValue,
} from "../../src/web/chart/core/types.ts";

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function lineValues(count: number, seed = 42, start = 100): number[] {
  const random = mulberry32(seed);
  const out: number[] = [];
  let value = start;
  for (let index = 0; index < count; index += 1) {
    value += (random() - 0.5) * 4;
    out.push(Math.round(value * 100) / 100);
  }
  return out;
}

export function candles(
  count: number,
  startTime = Date.UTC(2026, 0, 5, 9, 30) / 1000,
  seed = 7,
  interval = 60,
): Candle[] {
  const random = mulberry32(seed);
  const out: Candle[] = [];
  let price = 100;
  for (let index = 0; index < count; index += 1) {
    const open = price;
    const change = (random() - 0.48) * 1.4;
    const close = Math.max(1, open + change);
    const high = Math.max(open, close) + random() * 0.6;
    const low = Math.min(open, close) - random() * 0.6;
    out.push({
      time: startTime + index * interval,
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume: Math.round(500 + random() * 1500),
    });
    price = close;
  }
  return out;
}

export function scatterPoints(count: number, seed = 11): ScatterPoint[] {
  const random = mulberry32(seed);
  return Array.from({ length: count }, (_, index) => ({
    id: `p-${index}`,
    x: Math.round(random() * 1000) / 10,
    y: Math.round(random() * 1000) / 10,
    size: Math.round(10 + random() * 90),
    group: index % 3 === 0 ? "A" : index % 3 === 1 ? "B" : "C",
  }));
}

export function depthLevels(
  levels: number,
  mid: number,
  seed = 5,
): { bids: DepthLevel[]; asks: DepthLevel[] } {
  const random = mulberry32(seed);
  const bids: DepthLevel[] = [];
  const asks: DepthLevel[] = [];
  for (let index = 0; index < levels; index += 1) {
    bids.push({
      price: Math.round((mid - 0.5 - index * 0.25) * 100) / 100,
      size: Math.round((1 + random() * 8) * 1000) / 1000,
    });
    asks.push({
      price: Math.round((mid + 0.5 + index * 0.25) * 100) / 100,
      size: Math.round((1 + random() * 8) * 1000) / 1000,
    });
  }
  return { bids, asks };
}

export const pieSlices: PieSlice[] = [
  { id: "equities", label: "Equities", value: 42, tone: "series-1" },
  { id: "bonds", label: "Bonds", value: 28, tone: "series-2" },
  { id: "cash", label: "Cash", value: 18, tone: "series-3" },
  { id: "crypto", label: "Crypto", value: 12, tone: "series-4" },
];

export function timeSeries(count: number, seed = 3, start = 100): TimeValue[] {
  return lineValues(count, seed, start).map((value, index) => ({
    time: Date.UTC(2026, 0, 5, 9, 30) / 1000 + index * 60,
    value,
  }));
}
