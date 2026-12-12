/**
 * Footprint (cluster) chart maths.
 *
 * A footprint bar holds price levels, and each level carries bid and ask
 * volume. Normalisation merges duplicate times and duplicate prices, drops
 * levels with no positive volume and orders bars by time and levels by price.
 * Every function is pure and never reads the DOM.
 */

import { clamp } from "./scale.ts";
import { mirrorX } from "./layout.ts";

/** Largest number of bars a footprint chart draws. */
export const MAX_FOOTPRINT_BARS = 120;

export interface FootprintLevel {
  price: number;
  bid?: number;
  ask?: number;
}

export interface FootprintBar {
  time: number;
  levels: readonly FootprintLevel[];
}

/** One clean level. Bid, ask, total and delta are never negative. */
export interface FootprintLevelVolume {
  price: number;
  bid: number;
  ask: number;
  total: number;
  delta: number;
}

/** One clean bar. Duplicate times and prices are already merged. */
export interface FootprintBarData {
  time: number;
  /** Sorted by price, descending. */
  levels: FootprintLevelVolume[];
}

export interface FootprintBarStats {
  bidVolume: number;
  askVolume: number;
  /** Ask volume minus bid volume. */
  delta: number;
  total: number;
  /** Highest total volume. Ties go to the price nearest the bar mid. */
  pocPrice: number;
  /** Prices in the value area, sorted descending. Empty without volume. */
  valueAreaPrices: number[];
}

export interface FootprintPriceDomain {
  min: number;
  max: number;
}

export interface FootprintProfileEntry {
  price: number;
  bid: number;
  ask: number;
  total: number;
}

export interface FootprintTableRow {
  time: number;
  price: number;
  bid: number;
  ask: number;
  total: number;
}

export interface FootprintTableOptions {
  /** Bars to keep, newest last. Defaults to MAX_FOOTPRINT_BARS. */
  maxBars?: number;
  /** Body rows to keep, newest last. 0 means no cap. Defaults to 200. */
  maxRows?: number;
}

export interface FootprintRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FootprintTextPosition {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}

export interface FootprintCellGeometry extends FootprintRect {
  time: number;
  price: number;
  bid: number;
  ask: number;
  total: number;
  delta: number;
  /** Index in the shared price rows, from the highest price down. */
  row: number;
  bidRect: FootprintRect;
  askRect: FootprintRect;
  bidLabel: FootprintTextPosition;
  askLabel: FootprintTextPosition;
  label: FootprintTextPosition;
}

export interface FootprintBarGeometry {
  time: number;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  stats: FootprintBarStats;
  cells: FootprintCellGeometry[];
}

export interface FootprintProfileBar extends FootprintRect {
  price: number;
  row: number;
  bid: number;
  ask: number;
  total: number;
}

export interface FootprintAxisTick {
  value: number;
  y: number;
  row: number;
}

export interface FootprintTimeTick {
  value: number;
  x: number;
  index: number;
}

export interface FootprintGeometryOptions {
  /** Mirrors every x, so the price axis moves to the right. */
  rtl?: boolean;
  /** Value area share, clamped to 0..1. Defaults to 0.7. */
  valueArea?: number;
  /** Bars to draw, newest last. Clamped to 1..MAX_FOOTPRINT_BARS. */
  maxBars?: number;
  /** Reserves a right-side volume profile gutter. Defaults to true. */
  showProfile?: boolean;
}

export interface FootprintGeometry {
  width: number;
  height: number;
  rtl: boolean;
  plot: FootprintRect;
  /** Width of one bar column, including the gap. */
  slotWidth: number;
  /** Drawn bar width, after the gap. */
  barWidth: number;
  rowHeight: number;
  priceMin: number;
  priceMax: number;
  /** Shared price rows, sorted descending. */
  priceRows: number[];
  bars: FootprintBarGeometry[];
  cells: FootprintCellGeometry[];
  profile: FootprintProfileBar[];
  profileMax: number;
  profileWidth: number;
  maxSideVolume: number;
  maxAbsDelta: number;
  levelCount: number;
  priceTicks: FootprintAxisTick[];
  timeTicks: FootprintTimeTick[];
  priceToY(price: number): number;
  rowIndex(price: number): number;
  priceAtRow(row: number): number;
}

function finiteNumber(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function positiveVolume(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

/** Bars to draw. 0, negative and non-finite values keep the default. */
export function clampMaxBars(value: unknown): number {
  const requested = Math.trunc(finiteNumber(value, MAX_FOOTPRINT_BARS));
  if (!(requested > 0)) return MAX_FOOTPRINT_BARS;
  return Math.min(MAX_FOOTPRINT_BARS, requested);
}

/** Merge duplicate prices and drop levels without positive volume. */
function mergeLevels(levels: readonly FootprintLevel[] | undefined): FootprintLevelVolume[] {
  if (!Array.isArray(levels) || levels.length === 0) return [];
  const prices = new Map<number, { bid: number; ask: number }>();

  for (const level of levels) {
    if (typeof level !== "object" || level === null) continue;
    const price = Number(level.price);
    if (!Number.isFinite(price)) continue;
    const bid = positiveVolume(level.bid);
    const ask = positiveVolume(level.ask);
    if (bid + ask <= 0) continue;
    const merged = prices.get(price) ?? { bid: 0, ask: 0 };
    merged.bid += bid;
    merged.ask += ask;
    prices.set(price, merged);
  }

  const clean: FootprintLevelVolume[] = [];
  for (const [price, volume] of prices) {
    const total = volume.bid + volume.ask;
    if (!(total > 0)) continue;
    clean.push({
      price,
      bid: volume.bid,
      ask: volume.ask,
      total,
      delta: volume.ask - volume.bid,
    });
  }
  clean.sort((a, b) => b.price - a.price);
  return clean;
}

/**
 * Normalise raw footprint bars.
 *
 * Non-finite times are dropped. Bars with the same time merge their levels,
 * and levels with the same price merge their volumes. Bars sort by time,
 * levels by price descending.
 */
export function normalizeFootprintBars(
  bars: readonly FootprintBar[] | undefined,
): FootprintBarData[] {
  if (!Array.isArray(bars) || bars.length === 0) return [];
  const byTime = new Map<number, Map<number, { bid: number; ask: number }>>();

  for (const bar of bars) {
    if (typeof bar !== "object" || bar === null) continue;
    const time = Number(bar.time);
    if (!Number.isFinite(time)) continue;
    const levels = Array.isArray(bar.levels) ? bar.levels : [];
    let prices = byTime.get(time);
    if (!prices) {
      prices = new Map();
      byTime.set(time, prices);
    }
    for (const level of levels) {
      if (typeof level !== "object" || level === null) continue;
      const price = Number(level.price);
      if (!Number.isFinite(price)) continue;
      const bid = positiveVolume(level.bid);
      const ask = positiveVolume(level.ask);
      if (bid + ask <= 0) continue;
      const merged = prices.get(price) ?? { bid: 0, ask: 0 };
      merged.bid += bid;
      merged.ask += ask;
      prices.set(price, merged);
    }
  }

  const result: FootprintBarData[] = [];
  for (const [time, prices] of byTime) {
    const levels: FootprintLevelVolume[] = [];
    for (const [price, volume] of prices) {
      const total = volume.bid + volume.ask;
      if (!(total > 0)) continue;
      levels.push({
        price,
        bid: volume.bid,
        ask: volume.ask,
        total,
        delta: volume.ask - volume.bid,
      });
    }
    levels.sort((a, b) => b.price - a.price);
    result.push({ time, levels });
  }
  result.sort((a, b) => a.time - b.time);
  return result;
}

function statsFromLevels(levels: FootprintLevelVolume[], valueArea: number): FootprintBarStats {
  if (levels.length === 0) {
    return {
      bidVolume: 0,
      askVolume: 0,
      delta: 0,
      total: 0,
      pocPrice: 0,
      valueAreaPrices: [],
    };
  }

  let bidVolume = 0;
  let askVolume = 0;
  let total = 0;
  for (const level of levels) {
    bidVolume += level.bid;
    askVolume += level.ask;
    total += level.total;
  }

  const mid = (levels[0].price + levels[levels.length - 1].price) / 2;
  let pocIndex = 0;
  let bestTotal = levels[0].total;
  for (let index = 1; index < levels.length; index += 1) {
    const level = levels[index];
    if (level.total > bestTotal) {
      pocIndex = index;
      bestTotal = level.total;
      continue;
    }
    if (level.total === bestTotal) {
      const distance = Math.abs(level.price - mid);
      const current = Math.abs(levels[pocIndex].price - mid);
      // A later price has the same value only when it is closer to the mid.
      if (distance < current) pocIndex = index;
    }
  }

  const share = clamp(finiteNumber(valueArea, 0.7), 0, 1);
  const included = new Set<number>([pocIndex]);
  let cumulative = bestTotal;
  let left = pocIndex - 1;
  let right = pocIndex + 1;
  const target = share * total;

  while (cumulative < target && (left >= 0 || right < levels.length)) {
    let takeLeft: boolean;
    if (left < 0) {
      takeLeft = false;
    } else if (right >= levels.length) {
      takeLeft = true;
    } else {
      takeLeft = levels[left].total >= levels[right].total;
    }
    const index = takeLeft ? left : right;
    included.add(index);
    cumulative += levels[index].total;
    if (takeLeft) {
      left -= 1;
    } else {
      right += 1;
    }
  }

  const valueAreaPrices: number[] = [];
  for (const index of included) valueAreaPrices.push(levels[index].price);
  valueAreaPrices.sort((a, b) => b - a);

  return {
    bidVolume,
    askVolume,
    delta: askVolume - bidVolume,
    total,
    pocPrice: levels[pocIndex].price,
    valueAreaPrices,
  };
}

/**
 * Stats for one bar.
 *
 * The point of control is the price with the highest total volume. On a tie
 * the price nearest the bar mid wins, and an equal distance keeps the higher
 * price. The value area grows from the POC toward the neighbour with the
 * larger volume until the covered share reaches `valueArea`.
 */
export function footprintBarStats(bar: FootprintBar, valueArea = 0.7): FootprintBarStats {
  const levels = mergeLevels(bar?.levels);
  return statsFromLevels(levels, valueArea);
}

/** Minimum and maximum price across every bar. */
export function footprintPriceDomain(
  bars: readonly FootprintBar[] | undefined,
): FootprintPriceDomain {
  const normalized = normalizeFootprintBars(bars);
  return priceDomainOf(normalized);
}

function priceDomainOf(bars: readonly FootprintBarData[]): FootprintPriceDomain {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const bar of bars) {
    for (const level of bar.levels) {
      if (level.price < min) min = level.price;
      if (level.price > max) max = level.price;
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 0 };
  return { min, max };
}

/** Total volume for every price across every bar, sorted by price descending. */
export function footprintProfile(
  bars: readonly FootprintBar[] | undefined,
): FootprintProfileEntry[] {
  return profileOf(normalizeFootprintBars(bars));
}

function profileOf(bars: readonly FootprintBarData[]): FootprintProfileEntry[] {
  const prices = new Map<number, { bid: number; ask: number }>();
  for (const bar of bars) {
    for (const level of bar.levels) {
      const merged = prices.get(level.price) ?? { bid: 0, ask: 0 };
      merged.bid += level.bid;
      merged.ask += level.ask;
      prices.set(level.price, merged);
    }
  }
  const profile: FootprintProfileEntry[] = [];
  for (const [price, volume] of prices) {
    const total = volume.bid + volume.ask;
    if (!(total > 0)) continue;
    profile.push({ price, bid: volume.bid, ask: volume.ask, total });
  }
  profile.sort((a, b) => b.price - a.price);
  return profile;
}

function positiveSize(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

/** Mirror a left edge so the whole rectangle stays inside the chart. */
function mirrorRect(x: number, width: number, total: number, rtl: boolean): number {
  return rtl ? total - x - width : x;
}

/** Nearest row in a descending price list. Ties keep the higher price. */
function nearestRow(rows: readonly number[], price: number): number {
  if (rows.length === 0) return -1;
  if (!Number.isFinite(price)) return 0;
  let low = 0;
  let high = rows.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const value = rows[middle];
    if (value === price) return middle;
    if (value > price) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  if (low <= 0) return 0;
  if (low >= rows.length) return rows.length - 1;
  const above = rows[low - 1];
  const below = rows[low];
  return price - below <= above - price ? low : low - 1;
}

/**
 * Geometry for a footprint chart.
 *
 * Price rows are shared across bars, so a level at the same price lines up
 * everywhere. Bars take the last `maxBars` entries. RTL mirrors every x; the
 * price rows and their y positions do not change.
 */
export function footprintGeometry(
  bars: readonly FootprintBar[] | undefined,
  width = 1000,
  height = 300,
  options: FootprintGeometryOptions = {},
): FootprintGeometry {
  const w = positiveSize(width, 1000);
  const h = positiveSize(height, 300);
  const rtl = Boolean(options.rtl);
  const valueArea = clamp(finiteNumber(options.valueArea, 0.7), 0, 1);
  const cap = clampMaxBars(options.maxBars);
  const showProfile = options.showProfile !== false;

  const normalized = normalizeFootprintBars(bars);
  const visible = normalized.length > cap ? normalized.slice(normalized.length - cap) : normalized;
  const profileEntries = profileOf(visible);
  const rows = profileEntries.map((entry) => entry.price);
  const rowByPrice = new Map<number, number>();
  for (let index = 0; index < rows.length; index += 1) rowByPrice.set(rows[index], index);

  const rowCount = Math.max(1, rows.length);
  const axisWidth = Math.min(56, w * 0.22);
  const pad = Math.min(8, w * 0.02);
  const profileWidth = showProfile && rows.length > 0 ? Math.min(140, Math.max(0, w * 0.16)) : 0;
  const gutter = profileWidth > 0 ? Math.min(8, w * 0.01) : 0;
  const plotWidth = Math.max(1, w - axisWidth - pad - profileWidth - gutter);
  const plotLtrX = axisWidth;
  const plotY = Math.min(6, h * 0.02);
  const plotHeight = Math.max(1, h - plotY * 2);
  const rowHeight = plotHeight / rowCount;
  const slotWidth = visible.length > 0 ? plotWidth / visible.length : plotWidth;
  const barGap = Math.min(1, slotWidth * 0.08);
  const barWidth = Math.max(0.01, Math.min(slotWidth, slotWidth - barGap));
  const plot = {
    x: mirrorRect(plotLtrX, plotWidth, w, rtl),
    y: plotY,
    width: plotWidth,
    height: plotHeight,
  };

  let profileMax = 0;
  for (const entry of profileEntries) {
    if (entry.total > profileMax) profileMax = entry.total;
  }

  const cells: FootprintCellGeometry[] = [];
  const barGeometry: FootprintBarGeometry[] = [];
  let maxSideVolume = 0;
  let maxAbsDelta = 0;

  for (let barIndex = 0; barIndex < visible.length; barIndex += 1) {
    const bar = visible[barIndex];
    const barLtrX = plotLtrX + barIndex * slotWidth;
    const barX = mirrorRect(barLtrX, barWidth, w, rtl);
    const stats = statsFromLevels(bar.levels, valueArea);
    const barCells: FootprintCellGeometry[] = [];

    for (const level of bar.levels) {
      const row = rowByPrice.get(level.price);
      if (row === undefined) continue;
      const cellY = plotY + row * rowHeight;
      const cellX = barX;
      const half = barWidth / 2;
      const bidLtrX = barLtrX;
      const askLtrX = barLtrX + half;
      const bidRect = {
        x: mirrorRect(bidLtrX, half, w, rtl),
        y: cellY,
        width: half,
        height: rowHeight,
      };
      const askRect = {
        x: mirrorRect(askLtrX, half, w, rtl),
        y: cellY,
        width: half,
        height: rowHeight,
      };
      const labelY = cellY + rowHeight / 2;
      const labelPad = Math.min(4, barWidth * 0.08);
      const cell: FootprintCellGeometry = {
        time: bar.time,
        price: level.price,
        bid: level.bid,
        ask: level.ask,
        total: level.total,
        delta: level.delta,
        row,
        x: cellX,
        y: cellY,
        width: barWidth,
        height: rowHeight,
        bidRect,
        askRect,
        bidLabel: {
          x: mirrorX(barLtrX + labelPad, w, rtl),
          y: labelY,
          anchor: rtl ? "end" : "start",
        },
        askLabel: {
          x: mirrorX(barLtrX + barWidth - labelPad, w, rtl),
          y: labelY,
          anchor: rtl ? "start" : "end",
        },
        label: {
          x: mirrorX(barLtrX + barWidth / 2, w, rtl),
          y: labelY,
          anchor: "middle",
        },
      };
      barCells.push(cell);
      cells.push(cell);
      if (level.bid > maxSideVolume) maxSideVolume = level.bid;
      if (level.ask > maxSideVolume) maxSideVolume = level.ask;
      const magnitude = Math.abs(level.delta);
      if (magnitude > maxAbsDelta) maxAbsDelta = magnitude;
    }

    barGeometry.push({
      time: bar.time,
      index: barIndex,
      x: barX,
      y: plotY,
      width: barWidth,
      height: plotHeight,
      stats,
      cells: barCells,
    });
  }

  const profileX = plotLtrX + plotWidth + gutter;
  const profile: FootprintProfileBar[] = [];
  for (const entry of profileEntries) {
    const row = rowByPrice.get(entry.price);
    if (row === undefined) continue;
    const valueWidth =
      profileMax > 0 && Number.isFinite(entry.total)
        ? (entry.total / profileMax) * profileWidth
        : 0;
    // Right-align the profile, so every bar is anchored to the outer edge.
    const valueX = profileX + profileWidth - valueWidth;
    profile.push({
      price: entry.price,
      row,
      bid: entry.bid,
      ask: entry.ask,
      total: entry.total,
      x: mirrorRect(valueX, valueWidth, w, rtl),
      y: plotY + row * rowHeight,
      width: valueWidth,
      height: rowHeight,
    });
  }

  const priceTicks: FootprintAxisTick[] = [];
  if (rows.length > 0) {
    const stride = Math.max(1, Math.ceil(18 / Math.max(1, rowHeight)));
    let lastRow = -1;
    for (let row = 0; row < rows.length; row += stride) {
      priceTicks.push({
        value: rows[row],
        row,
        y: plotY + row * rowHeight + rowHeight / 2,
      });
      lastRow = row;
    }
    const finalRow = rows.length - 1;
    if (finalRow !== lastRow) {
      const finalY = plotY + finalRow * rowHeight + rowHeight / 2;
      const previous = priceTicks[priceTicks.length - 1];
      if (previous && finalY - previous.y < 18) {
        priceTicks[priceTicks.length - 1] = { value: rows[finalRow], row: finalRow, y: finalY };
      } else {
        priceTicks.push({ value: rows[finalRow], row: finalRow, y: finalY });
      }
    }
  }

  const timeTicks: FootprintTimeTick[] = [];
  if (visible.length > 0) {
    const stride = Math.max(1, Math.ceil(72 / Math.max(1, slotWidth)));
    let lastIndex = -1;
    for (let index = 0; index < visible.length; index += stride) {
      timeTicks.push({
        value: visible[index].time,
        index,
        x: mirrorX(plotLtrX + index * slotWidth + slotWidth / 2, w, rtl),
      });
      lastIndex = index;
    }
    const finalIndex = visible.length - 1;
    if (finalIndex !== lastIndex) {
      const finalX = mirrorX(plotLtrX + finalIndex * slotWidth + slotWidth / 2, w, rtl);
      const previous = timeTicks[timeTicks.length - 1];
      if (previous && Math.abs(finalX - previous.x) < 48) {
        timeTicks[timeTicks.length - 1] = {
          value: visible[finalIndex].time,
          index: finalIndex,
          x: finalX,
        };
      } else {
        timeTicks.push({ value: visible[finalIndex].time, index: finalIndex, x: finalX });
      }
    }
  }

  const domain = priceDomainOf(visible);

  return {
    width: w,
    height: h,
    rtl,
    plot,
    slotWidth,
    barWidth,
    rowHeight,
    priceMin: domain.min,
    priceMax: domain.max,
    priceRows: rows,
    bars: barGeometry,
    cells,
    profile,
    profileMax,
    profileWidth,
    maxSideVolume,
    maxAbsDelta,
    levelCount: cells.length,
    priceTicks,
    timeTicks,
    priceToY: (price) => {
      const row = nearestRow(rows, price);
      if (row < 0) return plotY + plotHeight / 2;
      return plotY + row * rowHeight + rowHeight / 2;
    },
    rowIndex: (price) => nearestRow(rows, price),
    priceAtRow: (row) => {
      if (rows.length === 0) return 0;
      const requested = Math.trunc(finiteNumber(row, 0));
      return rows[clamp(requested, 0, rows.length - 1)] ?? 0;
    },
  };
}

/**
 * Flat accessible rows, oldest bar first and highest price first.
 *
 * The last `maxRows` rows are kept, so the table follows the newest data. A
 * cap of 0 keeps every row.
 */
export function footprintTableRows(
  bars: readonly FootprintBar[] | undefined,
  options: FootprintTableOptions = {},
): FootprintTableRow[] {
  const cap = clampMaxBars(options.maxBars);
  const normalized = normalizeFootprintBars(bars);
  const visible = normalized.length > cap ? normalized.slice(normalized.length - cap) : normalized;

  let totalRows = 0;
  for (const bar of visible) totalRows += bar.levels.length;

  const requested = Math.trunc(finiteNumber(options.maxRows, 200));
  const maxRows = requested > 0 ? requested : 0;
  const start = maxRows > 0 && totalRows > maxRows ? totalRows - maxRows : 0;

  const rows: FootprintTableRow[] = [];
  let index = 0;
  for (const bar of visible) {
    for (const level of bar.levels) {
      if (index >= start) {
        rows.push({
          time: bar.time,
          price: level.price,
          bid: level.bid,
          ask: level.ask,
          total: level.total,
        });
      }
      index += 1;
    }
  }
  return rows;
}
