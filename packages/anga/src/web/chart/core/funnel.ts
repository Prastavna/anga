/**
 * Funnel chart maths.
 *
 * Pure functions only. The element passes explicit dimensions, so the same
 * code runs in a test, on the server and in the browser.
 *
 * Stages keep author order. Only positive finite values set the width. A zero
 * value still keeps a visible minimum width, and a negative value reads as
 * zero, so the shape never collapses to nothing and no coordinate becomes NaN.
 */

import type { DataTableModel } from "./a11y.ts";
import { formatValue } from "./format.ts";
import { clamp, round2 } from "./scale.ts";
import type { ChartTone } from "./types.ts";

/** Fixed view width for the server and the client. */
export const FUNNEL_DEFAULT_WIDTH = 640;
/** Default plot height in pixels. */
export const FUNNEL_DEFAULT_HEIGHT = 320;
/** Smallest accepted view width. */
export const FUNNEL_MIN_WIDTH = 80;
/** Smallest accepted plot height. */
export const FUNNEL_MIN_HEIGHT = 120;
/** Space between the plot edge and the shape. */
export const FUNNEL_PADDING = 8;
/** Default gap between two stages. */
export const FUNNEL_GAP = 2;
/** Smallest drawn stage size, in pixels, so a zero value stays visible. */
export const FUNNEL_MIN_STAGE_SIZE = 20;
/** Default body row cap for the hidden table. */
export const FUNNEL_TABLE_MAX_ROWS = 200;

const SERIES_TONES: ChartTone[] = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

export type FunnelOrientation = "vertical" | "horizontal";

export interface FunnelStage {
  /** Stable key for events and the table. Defaults to `stage-${index + 1}`. */
  id?: string;
  label: string;
  /** Only positive finite values set the width. Other values read as zero. */
  value: number;
  tone?: ChartTone;
  /** CSS colour. Wins over `tone`. */
  color?: string;
}

export interface NormalizedFunnelStage {
  id: string;
  label: string;
  value: number;
  tone: ChartTone;
  color: string;
}

export interface FunnelModel {
  stages: NormalizedFunnelStage[];
  /** Width reference. The first positive value, or the largest value. */
  reference: number;
}

export interface FunnelConversionRow {
  index: number;
  id: string;
  label: string;
  value: number;
  /** Share of the reference stage, from 0 to 1. */
  share: number;
  /** Share of the previous stage. The first stage reads as 1. */
  conversion: number;
}

export interface FunnelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FunnelPoint {
  x: number;
  y: number;
}

export interface FunnelStageGeometry extends FunnelConversionRow {
  tone: ChartTone;
  color: string;
  /** The trapezoid path. */
  path: string;
  /** Full band for the label layout and the pointer hit test. */
  band: FunnelBox;
  /** Bounding box of the trapezoid. */
  box: FunnelBox;
  center: FunnelPoint;
  /** Leading edge size: top width or left height. */
  leadingSize: number;
  /** Trailing edge size: bottom width or right height. */
  trailingSize: number;
}

export interface FunnelGeometry {
  width: number;
  height: number;
  orientation: FunnelOrientation;
  /** True only when a horizontal funnel is mirrored. */
  rtl: boolean;
  plot: FunnelBox;
  reference: number;
  stages: FunnelStageGeometry[];
}

export interface FunnelGeometryOptions {
  width?: number;
  height?: number;
  orientation?: FunnelOrientation;
  /** Mirror a horizontal funnel. A vertical funnel is already centred. */
  rtl?: boolean;
  padding?: number;
  gap?: number;
  minStageSize?: number;
}

export interface FunnelTableOptions {
  caption?: string;
  /** Body row cap. 0 means no cap. Defaults to 200. */
  maxRows?: number;
  formatValue?: (value: number) => string;
  formatPercent?: (ratio: number) => string;
  emptyText?: string;
}

export interface FunnelSummaryOptions {
  title?: string;
  formatValue?: (value: number) => string;
  formatPercent?: (ratio: number) => string;
  emptyText?: string;
}

function finiteNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toneFor(index: number): ChartTone {
  return SERIES_TONES[index % SERIES_TONES.length] ?? "series-1";
}

function isFunnelModel(value: unknown): value is FunnelModel {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Array.isArray((value as FunnelModel).stages) &&
    typeof (value as FunnelModel).reference === "number"
  );
}

function modelOf(input: FunnelModel | readonly FunnelStage[] | undefined): FunnelModel {
  return isFunnelModel(input)
    ? input
    : normalizeFunnel(input as readonly FunnelStage[] | undefined);
}

/**
 * Turn raw stages into the model the element draws.
 *
 * A non-finite or negative value reads as zero. The reference is the first
 * stage when it is positive; otherwise the largest stage keeps the shape
 * readable. An all-zero model uses a reference of one.
 */
export function normalizeFunnel(stages: readonly FunnelStage[] | undefined): FunnelModel {
  const source = Array.isArray(stages) ? stages : [];
  const normalized: NormalizedFunnelStage[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const item = source[index];
    if (typeof item !== "object" || item === null) continue;
    const rawId = item.id === null || item.id === undefined ? "" : String(item.id).trim();
    const rawLabel = item.label === null || item.label === undefined ? "" : String(item.label);
    const label = rawLabel.trim().length > 0 ? rawLabel : `Stage ${index + 1}`;
    const number = finiteNumber(item.value);
    const value = number !== null && number > 0 ? number : 0;
    normalized.push({
      id: rawId.length > 0 ? rawId : `stage-${index + 1}`,
      label,
      value,
      tone: item.tone ?? toneFor(index),
      color: typeof item.color === "string" ? item.color : "",
    });
  }

  let reference = normalized[0]?.value ?? 0;
  if (!(reference > 0)) {
    for (const stage of normalized) {
      if (stage.value > reference) reference = stage.value;
    }
  }
  if (!(reference > 0)) reference = 1;

  return { stages: normalized, reference };
}

/**
 * Conversions for every stage.
 *
 * `share` compares a stage with the reference (the first stage). `conversion`
 * compares it with the previous stage. A missing previous value reads as zero,
 * so the percentage never becomes Infinity or NaN.
 */
export function funnelConversions(
  input: FunnelModel | readonly FunnelStage[] | undefined,
): FunnelConversionRow[] {
  const model = modelOf(input);
  const rows: FunnelConversionRow[] = [];

  for (let index = 0; index < model.stages.length; index += 1) {
    const stage = model.stages[index];
    if (!stage) continue;
    const share = model.reference > 0 ? stage.value / model.reference : 0;
    let conversion = 0;
    if (index === 0) {
      conversion = stage.value > 0 ? 1 : 0;
    } else {
      const previous = model.stages[index - 1];
      conversion = previous && previous.value > 0 ? stage.value / previous.value : 0;
    }
    rows.push({
      index,
      id: stage.id,
      label: stage.label,
      value: stage.value,
      share,
      conversion,
    });
  }

  return rows;
}

function funnelPath(
  centerX: number,
  topY: number,
  topWidth: number,
  bottomY: number,
  bottomWidth: number,
): string {
  return (
    `M${round2(centerX - topWidth / 2)},${round2(topY)}` +
    `L${round2(centerX + topWidth / 2)},${round2(topY)}` +
    `L${round2(centerX + bottomWidth / 2)},${round2(bottomY)}` +
    `L${round2(centerX - bottomWidth / 2)},${round2(bottomY)}Z`
  );
}

function horizontalPath(
  leftX: number,
  leading: number,
  rightX: number,
  trailing: number,
  centerY: number,
): string {
  return (
    `M${round2(leftX)},${round2(centerY - leading / 2)}` +
    `L${round2(rightX)},${round2(centerY - trailing / 2)}` +
    `L${round2(rightX)},${round2(centerY + trailing / 2)}` +
    `L${round2(leftX)},${round2(centerY + leading / 2)}Z`
  );
}

/**
 * Fixed geometry for one funnel frame.
 *
 * Every stage is a trapezoid. A vertical funnel runs top to bottom and stays
 * centred; a horizontal funnel runs start to end and mirrors in RTL. The
 * returned band boxes cover the full row or column, so labels stay readable
 * when a trapezoid becomes narrow.
 */
export function funnelGeometry(
  input: FunnelModel | readonly FunnelStage[] | undefined,
  options: FunnelGeometryOptions = {},
): FunnelGeometry {
  const model = modelOf(input);
  const width = Math.max(FUNNEL_MIN_WIDTH, finiteNumber(options.width) ?? FUNNEL_DEFAULT_WIDTH);
  const height = Math.max(FUNNEL_MIN_HEIGHT, finiteNumber(options.height) ?? FUNNEL_DEFAULT_HEIGHT);
  const orientation: FunnelOrientation =
    options.orientation === "horizontal" ? "horizontal" : "vertical";
  const rtl = orientation === "horizontal" && options.rtl === true;
  const requestedPadding = finiteNumber(options.padding) ?? FUNNEL_PADDING;
  const padding = clamp(
    Number.isFinite(requestedPadding) ? requestedPadding : FUNNEL_PADDING,
    0,
    Math.min(width, height) / 4,
  );
  const plot: FunnelBox = {
    x: padding,
    y: padding,
    width: Math.max(0, width - padding * 2),
    height: Math.max(0, height - padding * 2),
  };
  const base: Omit<FunnelGeometry, "stages"> = {
    width,
    height,
    orientation,
    rtl,
    plot,
    reference: model.reference,
  };

  const count = model.stages.length;
  if (count === 0) return { ...base, stages: [] };

  const requestedGap = finiteNumber(options.gap) ?? FUNNEL_GAP;
  const gap = clamp(Number.isFinite(requestedGap) ? requestedGap : FUNNEL_GAP, 0, 24);
  const bandTrack = orientation === "vertical" ? plot.height : plot.width;
  const gapLimit = count > 1 ? bandTrack / (count * 3) : 0;
  const usedGap = Math.min(gap, Math.max(0, gapLimit));
  const bandSize = Math.max(0, (bandTrack - usedGap * (count - 1)) / count);
  const sizeTrack = orientation === "vertical" ? plot.width : plot.height;
  const minStageSize = clamp(
    finiteNumber(options.minStageSize) ?? FUNNEL_MIN_STAGE_SIZE,
    1,
    Math.max(1, sizeTrack),
  );
  const floor = Math.min(minStageSize, sizeTrack);

  const sizeFor = (value: number): number => {
    const ratio = model.reference > 0 ? value / model.reference : 0;
    return round2(clamp(sizeTrack * ratio, floor, sizeTrack));
  };

  const rows = funnelConversions(model);
  const stages: FunnelStageGeometry[] = [];

  for (let index = 0; index < count; index += 1) {
    const stage = model.stages[index];
    const row = rows[index];
    if (!stage || !row) continue;

    if (orientation === "vertical") {
      const topY = plot.y + index * (bandSize + usedGap);
      const leadingSize = sizeFor(stage.value);
      const next = model.stages[index + 1];
      const trailingSize = next ? sizeFor(next.value) : leadingSize;
      const centerX = plot.x + plot.width / 2;
      const boxWidth = Math.max(leadingSize, trailingSize);
      stages.push({
        ...row,
        tone: stage.tone,
        color: stage.color,
        path: funnelPath(centerX, topY, leadingSize, topY + bandSize, trailingSize),
        band: { x: plot.x, y: topY, width: plot.width, height: bandSize },
        box: {
          x: centerX - boxWidth / 2,
          y: topY,
          width: boxWidth,
          height: bandSize,
        },
        center: { x: round2(centerX), y: round2(topY + bandSize / 2) },
        leadingSize,
        trailingSize,
      });
      continue;
    }

    const offset = index * (bandSize + usedGap);
    const leftX = rtl ? plot.x + plot.width - bandSize - offset : plot.x + offset;
    const leadingSize = sizeFor(stage.value);
    const next = model.stages[index + 1];
    const trailingSize = next ? sizeFor(next.value) : leadingSize;
    const centerY = plot.y + plot.height / 2;
    const boxHeight = Math.max(leadingSize, trailingSize);
    stages.push({
      ...row,
      tone: stage.tone,
      color: stage.color,
      path: horizontalPath(leftX, leadingSize, leftX + bandSize, trailingSize, centerY),
      band: { x: leftX, y: plot.y, width: bandSize, height: plot.height },
      box: {
        x: leftX,
        y: centerY - boxHeight / 2,
        width: bandSize,
        height: boxHeight,
      },
      center: { x: round2(leftX + bandSize / 2), y: round2(centerY) },
      leadingSize,
      trailingSize,
    });
  }

  return { ...base, stages };
}

/**
 * Hidden data table. One row per stage, capped at 200 rows by default.
 *
 * The first rows are kept because a funnel reads from the top down. The
 * caption states the cap.
 */
export function funnelTable(
  input: FunnelModel | readonly FunnelStage[] | undefined,
  options: FunnelTableOptions = {},
): DataTableModel {
  const rows = funnelConversions(input);
  const title = (options.caption ?? "").trim() || "Funnel";
  const emptyText = options.emptyText ?? "No data";
  const valueText = options.formatValue ?? ((value: number) => formatValue(value));
  const percentText =
    options.formatPercent ??
    ((ratio: number) => formatValue(ratio, { format: "percent", maximumFractionDigits: 1 }));

  const requested = Math.floor(finiteNumber(options.maxRows) ?? FUNNEL_TABLE_MAX_ROWS);
  const maxRows = Math.max(0, requested);
  const limit = maxRows > 0 ? Math.min(rows.length, maxRows) : rows.length;
  const body = rows
    .slice(0, limit)
    .map((row) => [
      row.label,
      valueText(row.value),
      percentText(row.share),
      percentText(row.conversion),
    ]);

  return {
    caption:
      limit < rows.length
        ? `${title}. Showing the first ${limit} of ${rows.length} stages.`
        : rows.length === 0
          ? `${title}. ${emptyText}`
          : title,
    columns: ["Stage", "Value", "Share of first", "From previous"],
    rows: body,
  };
}

/** One visible sentence that summarises the funnel. */
export function funnelSummary(
  input: FunnelModel | readonly FunnelStage[] | undefined,
  options: FunnelSummaryOptions = {},
): string {
  const model = modelOf(input);
  const title = (options.title ?? "").trim() || "Funnel";
  const emptyText = options.emptyText ?? "No data";
  if (model.stages.length === 0) return `${title}. ${emptyText}`;

  const valueText = options.formatValue ?? ((value: number) => formatValue(value));
  const percentText =
    options.formatPercent ??
    ((ratio: number) => formatValue(ratio, { format: "percent", maximumFractionDigits: 1 }));
  const first = model.stages[0];
  const last = model.stages[model.stages.length - 1];
  const overall = model.reference > 0 && last ? last.value / model.reference : 0;

  return (
    `${title}. ${model.stages.length} stages. ` +
    `Starts at ${valueText(first?.value ?? 0)}. ` +
    `Ends at ${valueText(last?.value ?? 0)}. ` +
    `Overall conversion ${percentText(overall)}.`
  );
}
