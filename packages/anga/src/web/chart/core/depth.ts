/**
 * Order-book depth maths.
 *
 * Bids are sorted from the best bid down; asks from the best ask up. Both sides
 * share one cumulative quantity axis, because two independent scales would make
 * the shallower side look deep.
 */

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
