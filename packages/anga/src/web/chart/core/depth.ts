/**
 * Order-book depth maths.
 *
 * Bids are sorted from the best bid down; asks from the best ask up. Both sides
 * share one cumulative quantity axis, because two independent scales would make
 * the shallower side look deep.
 */

import { clamp, round2 } from "./scale.ts";
import { niceTicks } from "./ticks.ts";
import type { DepthLevel, DepthLevelLayout, DepthModel } from "./types.ts";

function cleanLevels(levels: readonly DepthLevel[], direction: "bid" | "ask"): DepthLevel[] {
  const clean = levels
    .filter(
      (level) => Number.isFinite(level.price) && Number.isFinite(level.size) && level.price >= 0,
    )
    .map((level) => ({ price: level.price, size: Math.max(0, level.size) }));
  clean.sort((a, b) => (direction === "bid" ? b.price - a.price : a.price - b.price));
  return clean;
}

function accumulate(levels: readonly DepthLevel[]): DepthLevelLayout[] {
  let total = 0;
  return levels.map((level) => {
    total += level.size;
    return { price: level.price, size: level.size, cumulative: total };
  });
}

export interface NormalizeDepthOptions {
  midPrice?: number;
  /** Keep at most this many levels per side, nearest the mid. 0 means all. */
  maxLevels?: number;
}

export function normalizeDepth(
  bids: readonly DepthLevel[] | undefined,
  asks: readonly DepthLevel[] | undefined,
  options: NormalizeDepthOptions = {},
): DepthModel {
  const cap = Math.max(0, options.maxLevels ?? 0);
  const bidLevels = cleanLevels(bids ?? [], "bid");
  const askLevels = cleanLevels(asks ?? [], "ask");
  const keptBids = cap > 0 ? bidLevels.slice(0, cap) : bidLevels;
  const keptAsks = cap > 0 ? askLevels.slice(0, cap) : askLevels;
  const bidLayout = accumulate(keptBids);
  const askLayout = accumulate(keptAsks);

  const bestBid = bidLayout[0]?.price ?? 0;
  const bestAsk = askLayout[0]?.price ?? 0;
  const suppliedMid = options.midPrice ?? 0;
  const mid =
    suppliedMid > 0
      ? suppliedMid
      : bestBid > 0 && bestAsk > 0
        ? (bestBid + bestAsk) / 2
        : bestBid || bestAsk || 0;
  const spread = bestBid > 0 && bestAsk > 0 ? bestAsk - bestBid : 0;
  const spreadPercent = mid > 0 ? (spread / mid) * 100 : 0;
  const totalBid = bidLayout.at(-1)?.cumulative ?? 0;
  const totalAsk = askLayout.at(-1)?.cumulative ?? 0;

  const prices = [
    ...bidLayout.map((level) => level.price),
    ...askLayout.map((level) => level.price),
  ];
  let priceMin = 0;
  let priceMax = 1;
  if (prices.length > 0) {
    priceMin = prices[0];
    priceMax = prices[0];
    for (const price of prices) {
      if (price < priceMin) priceMin = price;
      if (price > priceMax) priceMax = price;
    }
  }
  if (priceMax <= priceMin) {
    const pad = Math.abs(priceMin) * 0.001 || 1;
    priceMin -= pad;
    priceMax += pad;
  }

  return {
    bids: bidLayout,
    asks: askLayout,
    mid,
    bestBid,
    bestAsk,
    spread,
    spreadPercent,
    crossed: bestBid > 0 && bestAsk > 0 && bestBid >= bestAsk,
    totalBid,
    totalAsk,
    priceMin,
    priceMax,
    cumulativeMax: Math.max(totalBid, totalAsk, 1),
  };
}

/** Cumulative quantity at a price on one side, for a crosshair readout. */
export function cumulativeAt(
  levels: readonly DepthLevelLayout[],
  price: number,
  side: "bid" | "ask",
): number {
  let total = 0;
  for (const level of levels) {
    const included = side === "bid" ? level.price >= price : level.price <= price;
    if (included) total = level.cumulative;
  }
  return total;
}

/** One order-book state at one UTC epoch second. */
export interface DepthSnapshot {
  /** UTC epoch seconds. */
  time: number;
  bids: readonly DepthLevel[];
  asks: readonly DepthLevel[];
}

/** Largest number of snapshots kept by the pure normaliser. */
export const DEPTH_HISTORY_LIMIT = 5000;

function rawLevels(value: unknown): DepthLevel[] {
  if (!Array.isArray(value)) return [];
  const out: DepthLevel[] = [];
  for (const level of value) {
    if (typeof level !== "object" || level === null) continue;
    const price = Number((level as DepthLevel).price);
    const size = Number((level as DepthLevel).size);
    if (!Number.isFinite(price) || !Number.isFinite(size)) continue;
    out.push({ price, size });
  }
  return out;
}

function toLevels(levels: readonly DepthLevelLayout[]): DepthLevel[] {
  const out: DepthLevel[] = [];
  for (const level of levels) out.push({ price: level.price, size: level.size });
  return out;
}

/**
 * Clean, order and cap a snapshot history.
 *
 * Snapshots without a finite time are dropped. A repeated time keeps the last
 * snapshot in the input. Each side is sorted and cleaned by `normalizeDepth`.
 * The newest 5000 unique times survive.
 */
export function normalizeBookHistory(value: unknown): DepthSnapshot[] {
  if (!Array.isArray(value)) return [];
  const latest = new Map<number, { time: number; bids: DepthLevel[]; asks: DepthLevel[] }>();

  for (const raw of value) {
    if (typeof raw !== "object" || raw === null) continue;
    const record = raw as { time?: unknown; bids?: unknown; asks?: unknown };
    if (record.time === undefined || record.time === null) continue;
    const time = Number(record.time);
    if (!Number.isFinite(time)) continue;
    latest.set(time, {
      time,
      bids: rawLevels(record.bids),
      asks: rawLevels(record.asks),
    });
  }

  if (latest.size === 0) return [];
  const times: number[] = [];
  for (const time of latest.keys()) times.push(time);
  times.sort((a, b) => a - b);
  const start = Math.max(0, times.length - DEPTH_HISTORY_LIMIT);
  const out: DepthSnapshot[] = [];

  for (let index = start; index < times.length; index += 1) {
    const record = latest.get(times[index]);
    if (!record) continue;
    const model = normalizeDepth(record.bids, record.asks);
    out.push({
      time: record.time,
      bids: toLevels(model.bids),
      asks: toLevels(model.asks),
    });
  }

  return out;
}

export type DepthHeatmapMode = "size" | "cumulative";

export interface DepthHeatmapCell {
  timeIndex: number;
  price: number;
  size: number;
  side: "bid" | "ask";
  /** 0..1 share of the largest value on the same side. */
  intensity: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DepthHeatmapMid {
  timeIndex: number;
  time: number;
  mid: number;
  x: number;
  y: number;
}

export interface DepthHeatmapModel {
  snapshots: DepthSnapshot[];
  width: number;
  height: number;
  rtl: boolean;
  mode: DepthHeatmapMode;
  rows: number;
  columns: number;
  priceMin: number;
  priceMax: number;
  timeMin: number;
  timeMax: number;
  cells: DepthHeatmapCell[];
  mids: DepthHeatmapMid[];
  maxBid: number;
  maxAsk: number;
  maxSize: number;
  empty: boolean;
}

export interface DepthHeatmapOptions {
  /** Plot width in view units. Defaults to 1000. */
  width?: number;
  /** Plot height in view units. Defaults to 220. */
  height?: number;
  /** Newest snapshots kept. Defaults to 120 and never exceeds 5000. */
  historyLimit?: number;
  /** Any other value reads as `size`. */
  mode?: string;
  rtl?: boolean;
}

export interface DepthHeatmapTimeTick {
  timeIndex: number;
  time: number;
  x: number;
}

export interface DepthHeatmapTicks {
  priceTicks: number[];
  timeTicks: DepthHeatmapTimeTick[];
}

export interface DepthHeatmapSummaryOptions {
  label?: string;
  formatPrice?: (value: number) => string;
  formatSize?: (value: number) => string;
}

function finiteOr(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function historyLimitOf(value: unknown): number {
  const number = Math.trunc(finiteOr(value, 120));
  return clamp(number, 1, DEPTH_HISTORY_LIMIT);
}

function priceToY(price: number, min: number, max: number, height: number): number {
  const span = max - min;
  if (!(span > 0)) return height / 2;
  return clamp(height - ((price - min) / span) * height, 0, height);
}

/**
 * Grid model for an order-book heatmap.
 *
 * Time runs along x, price along y, with high prices at the top. The newest
 * `historyLimit` snapshots are kept in ascending time order. Level order does
 * not matter. The traversal is linear in the level count and never uses spread
 * arguments.
 *
 * `size` mode buckets the raw level size. `cumulative` mode buckets each side
 * and then accumulates the buckets from the best price outward.
 */
export function depthHeatmapModel(
  snapshots: readonly DepthSnapshot[],
  options: DepthHeatmapOptions = {},
): DepthHeatmapModel {
  const width = Math.max(1, finiteOr(options.width, 1000));
  const height = Math.max(1, finiteOr(options.height, 220));
  const rtl = options.rtl === true;
  const mode: DepthHeatmapMode = options.mode === "cumulative" ? "cumulative" : "size";
  const limit = historyLimitOf(options.historyLimit);
  const source = Array.isArray(snapshots) ? snapshots : [];
  const valid: DepthSnapshot[] = [];

  for (const snapshot of source) {
    if (typeof snapshot !== "object" || snapshot === null) continue;
    if (!Number.isFinite(Number(snapshot.time))) continue;
    if (!Array.isArray(snapshot.bids) || !Array.isArray(snapshot.asks)) continue;
    valid.push(snapshot);
  }
  valid.sort((a, b) => a.time - b.time);
  const kept = valid.length > limit ? valid.slice(valid.length - limit) : valid;

  let priceMin = Number.POSITIVE_INFINITY;
  let priceMax = Number.NEGATIVE_INFINITY;
  let hasPrice = false;

  for (const snapshot of kept) {
    const sides = [snapshot.bids, snapshot.asks];
    for (const side of sides) {
      for (const level of side) {
        const price = Number(level?.price);
        if (!Number.isFinite(price) || price < 0) continue;
        if (price < priceMin) priceMin = price;
        if (price > priceMax) priceMax = price;
        hasPrice = true;
      }
    }
  }

  if (!hasPrice) {
    priceMin = 0;
    priceMax = 1;
  } else if (priceMax <= priceMin) {
    const pad = Math.abs(priceMin) * 0.001 || 1;
    priceMin -= pad;
    priceMax += pad;
  }

  const rows = clamp(Math.round(height / 10), 12, 60);
  const columns = kept.length;
  const span = priceMax - priceMin;
  const columnWidth = columns > 0 ? width / columns : width;
  const rowHeight = height / rows;
  const cells: DepthHeatmapCell[] = [];
  const mids: DepthHeatmapMid[] = [];
  const bidValues = new Float64Array(rows);
  const askValues = new Float64Array(rows);
  const bidSeen = new Uint8Array(rows);
  const askSeen = new Uint8Array(rows);
  const priceOfRow = (row: number): number => priceMin + ((row + 0.5) / rows) * span;
  const rowOfPrice = (price: number): number =>
    clamp(Math.floor(((price - priceMin) / (span || 1)) * rows), 0, rows - 1);

  let maxBid = 0;
  let maxAsk = 0;

  for (let timeIndex = 0; timeIndex < columns; timeIndex += 1) {
    const snapshot = kept[timeIndex];
    bidValues.fill(0);
    askValues.fill(0);
    bidSeen.fill(0);
    askSeen.fill(0);

    let bestBid = 0;
    let bestAsk = 0;
    let hasBid = false;
    let hasAsk = false;

    for (const level of snapshot.bids) {
      const price = Number(level?.price);
      const size = Number(level?.size);
      if (!Number.isFinite(price) || !Number.isFinite(size) || price < 0) continue;
      const row = rowOfPrice(price);
      bidValues[row] += Math.max(0, size);
      bidSeen[row] = 1;
      if (!hasBid || price > bestBid) {
        bestBid = price;
        hasBid = true;
      }
    }

    for (const level of snapshot.asks) {
      const price = Number(level?.price);
      const size = Number(level?.size);
      if (!Number.isFinite(price) || !Number.isFinite(size) || price < 0) continue;
      const row = rowOfPrice(price);
      askValues[row] += Math.max(0, size);
      askSeen[row] = 1;
      if (!hasAsk || price < bestAsk) {
        bestAsk = price;
        hasAsk = true;
      }
    }

    if (mode === "cumulative") {
      let running = 0;
      for (let row = rows - 1; row >= 0; row -= 1) {
        running += bidValues[row];
        bidValues[row] = running;
      }
      running = 0;
      for (let row = 0; row < rows; row += 1) {
        running += askValues[row];
        askValues[row] = running;
      }
    }

    const mid =
      hasBid && hasAsk ? (bestBid + bestAsk) / 2 : hasBid ? bestBid : hasAsk ? bestAsk : 0;
    const x = rtl ? width - (timeIndex + 0.5) * columnWidth : (timeIndex + 0.5) * columnWidth;
    mids.push({
      timeIndex,
      time: snapshot.time,
      mid,
      x: round2(clamp(x, 0, width)),
      y: round2(priceToY(mid, priceMin, priceMax, height)),
    });

    const cellX = rtl ? width - (timeIndex + 1) * columnWidth : timeIndex * columnWidth;

    for (let row = 0; row < rows; row += 1) {
      const cellY = height - (row + 1) * rowHeight;
      const price = round2(priceOfRow(row));
      const xRounded = round2(clamp(cellX, 0, width));
      const yRounded = round2(clamp(cellY, 0, height));
      const cellWidth = round2(columnWidth);
      const cellHeight = round2(rowHeight);

      if (bidSeen[row] === 1) {
        const size = bidValues[row];
        if (size > maxBid) maxBid = size;
        cells.push({
          timeIndex,
          price,
          size,
          side: "bid",
          intensity: 0,
          x: xRounded,
          y: yRounded,
          width: cellWidth,
          height: cellHeight,
        });
      }
      if (askSeen[row] === 1) {
        const size = askValues[row];
        if (size > maxAsk) maxAsk = size;
        cells.push({
          timeIndex,
          price,
          size,
          side: "ask",
          intensity: 0,
          x: xRounded,
          y: yRounded,
          width: cellWidth,
          height: cellHeight,
        });
      }
    }
  }

  for (const cell of cells) {
    const max = cell.side === "bid" ? maxBid : maxAsk;
    cell.intensity = max > 0 ? clamp(cell.size / max, 0, 1) : 0;
  }

  return {
    snapshots: kept.slice(),
    width,
    height,
    rtl,
    mode,
    rows,
    columns,
    priceMin,
    priceMax,
    timeMin: kept[0]?.time ?? 0,
    timeMax: kept[kept.length - 1]?.time ?? 0,
    cells,
    mids,
    maxBid,
    maxAsk,
    maxSize: Math.max(maxBid, maxAsk),
    empty: cells.length === 0,
  };
}

/** Price and time labels for the heatmap axes. */
export function depthHeatmapTicks(model: DepthHeatmapModel): DepthHeatmapTicks {
  const priceTicks = model.empty ? [] : niceTicks(model.priceMin, model.priceMax, 5);
  const timeTicks: DepthHeatmapTimeTick[] = [];
  const count = model.columns;

  if (count > 0) {
    const wanted = Math.min(5, count);
    const columnWidth = model.width / count;
    for (let step = 0; step < wanted; step += 1) {
      const index = wanted === 1 ? 0 : Math.round((step * (count - 1)) / (wanted - 1));
      const previous = timeTicks[timeTicks.length - 1];
      if (previous && previous.timeIndex === index) continue;
      const x = model.rtl ? model.width - (index + 0.5) * columnWidth : (index + 0.5) * columnWidth;
      timeTicks.push({
        timeIndex: index,
        time: model.snapshots[index]?.time ?? 0,
        x: round2(clamp(x, 0, model.width)),
      });
    }
  }

  return { priceTicks, timeTicks };
}

/**
 * Readable summary. It names the strongest level and the newest mid, so the
 * figure is never encoded by colour alone.
 */
export function depthHeatmapSummary(
  model: DepthHeatmapModel,
  options: DepthHeatmapSummaryOptions = {},
): string {
  const label = (options.label ?? "").trim() || "Order book depth heatmap";
  if (model.empty || model.columns === 0) return `${label}. No order book history.`;

  let strongest: DepthHeatmapCell | null = null;
  for (const cell of model.cells) {
    if (!strongest || cell.size > strongest.size) strongest = cell;
  }
  const newestMid = model.mids.length > 0 ? model.mids[model.mids.length - 1] : null;
  const formatPrice = options.formatPrice ?? ((value: number) => String(round2(value)));
  const formatSize = options.formatSize ?? ((value: number) => String(round2(value)));
  const snapshotWord = model.columns === 1 ? "snapshot" : "snapshots";
  const parts = [`${label}.`, `${model.columns} ${snapshotWord}, ${model.rows} price rows.`];

  if (strongest) {
    parts.push(
      `Strongest ${strongest.side} ${formatSize(strongest.size)} at ${formatPrice(strongest.price)}.`,
    );
  }
  if (newestMid) parts.push(`Newest mid ${formatPrice(newestMid.mid)}.`);
  return parts.join(" ");
}
