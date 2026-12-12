/**
 * Chart geometry model.
 *
 * Pure data. The element measures the plot and passes the dimensions in. This
 * module only uses the shared scale, tick, path and data helpers, so tests and
 * the server renderer run the same maths as the browser.
 */

import { normalizeSeries, stackSeries } from "./core/data.ts";
import { decimateValues } from "./core/decimate.ts";
import { labelStride, plotBox, visibleLabelIndex, type PlotBox } from "./core/layout.ts";
import { areaPath, linePath, rectPath } from "./core/path.ts";
import { bandScale, clamp, linearScale, resolveDomain } from "./core/scale.ts";
import { niceTicks, tickCountForHeight } from "./core/ticks.ts";
import type { ChartSeries, ChartTone, DataPoint, NormalizedSeries } from "./core/types.ts";

export interface ChartModelInput {
  type: string;
  values: readonly (number | null | undefined)[];
  labels: readonly string[];
  series: readonly ChartSeries[] | undefined;
  /** Per-series hidden overrides set by the legend. */
  hidden: ReadonlyMap<string, boolean>;
  tone: string;
  min: number;
  max: number;
  width: number;
  height: number;
  rtl: boolean;
  /** Maximum line/area points. 0 or fewer disables decimation. Bars never decimate. */
  maxPoints?: number;
}

export interface YTickMark {
  value: number;
  y: number;
}

export interface XTickMark {
  index: number;
  x: number;
}

export interface LineMark {
  seriesIndex: number;
  id: string;
  name: string;
  tone: ChartTone;
  color: string;
  dashed: boolean;
  decimated: boolean;
  points: (DataPoint | null)[];
  path: string;
  area: string | null;
}

export interface BarMark {
  seriesIndex: number;
  id: string;
  name: string;
  tone: ChartTone;
  color: string;
  index: number;
  base: number;
  top: number;
  x: number;
  y: number;
  width: number;
  height: number;
  path: string;
}

export interface ChartModel {
  type: string;
  series: NormalizedSeries[];
  visible: NormalizedSeries[];
  labels: string[];
  length: number;
  plot: PlotBox;
  width: number;
  height: number;
  rtl: boolean;
  domain: [number, number];
  baselineY: number;
  yTicks: YTickMark[];
  xTicks: XTickMark[];
  xCenters: number[];
  lines: LineMark[];
  bars: BarMark[];
  hasData: boolean;
  isEmpty: boolean;
  yForValue(value: number): number;
  nearestIndex(x: number): number | null;
}

interface BarSlot {
  key: string;
  entries: { series: NormalizedSeries; visibleIndex: number }[];
}

const LINE_INSETS = { top: 10, right: 8, bottom: 10, left: 8 };
const SPARK_INSETS = { top: 3, right: 3, bottom: 3, left: 3 };

function isBar(series: NormalizedSeries): boolean {
  return series.type === "bar";
}

function hasValue(series: NormalizedSeries): boolean {
  for (const value of series.data) {
    if (value !== null && Number.isFinite(value)) return true;
  }
  return false;
}

/**
 * Collect domain values without `push(...array)`. A spread of a large series
 * can exceed the engine argument limit before decimation has a chance to run.
 */
function domainValues(
  visible: readonly NormalizedSeries[],
  stacks: ReturnType<typeof stackSeries> | null,
): (number | null)[] {
  const values: (number | null)[] = [];
  if (stacks) {
    for (const entry of stacks) {
      for (const value of entry.base) values.push(value);
      for (const value of entry.top) values.push(value);
    }
  } else {
    for (const item of visible) {
      for (const value of item.data) values.push(value);
    }
  }
  return values;
}

export function buildChartModel(input: ChartModelInput): ChartModel {
  const type = input.type || "line";
  const sparkline = type === "sparkline";
  const normalized = normalizeSeries(input.series, input.values, input.labels, {
    type,
    defaultTone: (input.tone || "accent") as ChartTone,
  });
  const series = normalized.map((item) => {
    const override = input.hidden.get(item.id);
    return {
      ...item,
      // This element has one value scale. Right axes are not implemented.
      axis: "left" as const,
      hidden: override === undefined ? item.hidden : override,
    };
  });
  const visible = series.filter((item) => !item.hidden);
  const labels = Array.from(input.labels ?? [], (label) => String(label));
  const length = Math.max(labels.length, ...series.map((item) => item.data.length), 0);

  const insets = sparkline ? SPARK_INSETS : LINE_INSETS;
  const plot = plotBox(Math.max(1, input.width), Math.max(1, input.height), insets);
  const hasData = visible.some(hasValue);
  const hasBars = visible.some(isBar);
  const hasArea = visible.some((item) => item.type === "area");
  const auto = input.min === 0 && input.max === 0;
  const includeZero = auto && (hasBars || hasArea);
  const pad = sparkline ? 0.12 : includeZero ? 0 : 0.06;
  const needsStacks = visible.some((item) => isBar(item) || item.stack !== null);
  const stacks = needsStacks ? stackSeries(visible) : null;
  const domain = resolveDomain(domainValues(visible, stacks), input.min, input.max, {
    includeZero,
    pad,
  });

  const y = linearScale(domain, [plot.y + plot.height, plot.y]);
  const baselineY = clamp(y.map(0), plot.y, plot.y + plot.height);

  const yTicks: YTickMark[] = sparkline
    ? []
    : niceTicks(domain[0], domain[1], tickCountForHeight(plot.height)).map((value) => ({
        value,
        y: y.map(value),
      }));

  const band = hasBars ? bandScale(length, [plot.x, plot.x + plot.width]) : null;
  const mirror = (value: number): number =>
    input.rtl ? plot.x + plot.width - (value - plot.x) : value;

  const xCenters: number[] = [];
  for (let index = 0; index < length; index += 1) {
    if (band) {
      xCenters.push(mirror(band.center(index)));
    } else if (length <= 1) {
      xCenters.push(plot.x + plot.width / 2);
    } else {
      xCenters.push(mirror(plot.x + (index / (length - 1)) * plot.width));
    }
  }

  const step = band ? band.step : length > 1 ? plot.width / (length - 1) : plot.width;
  const filledLabels = labels.map((label) => label);
  const stride = labelStride(filledLabels.length > 0 ? filledLabels : ["1"], step);
  const xTicks: XTickMark[] = [];
  if (!sparkline) {
    for (let index = 0; index < length; index += 1) {
      const label = labels[index];
      if (!label) continue;
      if (visibleLabelIndex(index, length, stride)) {
        xTicks.push({ index, x: xCenters[index] });
      }
    }
  }

  const maxPoints = Math.floor(input.maxPoints ?? 0);
  const lines: LineMark[] = [];
  for (let visibleIndex = 0; visibleIndex < visible.length; visibleIndex += 1) {
    const item = visible[visibleIndex];
    if (item.type !== "line" && item.type !== "area") continue;

    const decimated = maxPoints >= 3 && item.data.length > maxPoints;
    const samples = decimated
      ? decimateValues(item.data, maxPoints)
      : item.data.map((value, index) => ({ index, value }));
    const points: (DataPoint | null)[] = samples.map((sample) =>
      sample.value === null
        ? null
        : {
            x: xCenters[sample.index] ?? plot.x + plot.width / 2,
            y: y.map(sample.value),
          },
    );
    const path = linePath(points);
    if (!path) continue;
    lines.push({
      seriesIndex: visibleIndex,
      id: item.id,
      name: item.name,
      tone: item.tone,
      color: item.color,
      dashed: item.dashed,
      decimated,
      points,
      path,
      area: item.type === "area" ? areaPath(points, baselineY) : null,
    });
  }

  const bars: BarMark[] = [];
  const slots: BarSlot[] = [];
  const slotIndex = new Map<string, number>();
  for (let visibleIndex = 0; visibleIndex < visible.length; visibleIndex += 1) {
    const item = visible[visibleIndex];
    if (!isBar(item)) continue;
    const key = item.stack ?? `id:${item.id}`;
    let position = slotIndex.get(key);
    if (position === undefined) {
      position = slots.length;
      slotIndex.set(key, position);
      slots.push({ key, entries: [] });
    }
    slots[position].entries.push({ series: item, visibleIndex });
  }

  if (band && slots.length > 0) {
    const slotGap = slots.length > 1 ? Math.min(2, band.bandwidth * 0.1) : 0;
    const slotWidth = Math.max(1, (band.bandwidth - slotGap * (slots.length - 1)) / slots.length);
    const radius = Math.min(3, slotWidth / 2);

    for (let index = 0; index < length; index += 1) {
      const center = band.center(index);
      for (let slot = 0; slot < slots.length; slot += 1) {
        const offset = (slot - (slots.length - 1) / 2) * (slotWidth + slotGap);
        const barCenter = mirror(center + offset);
        for (const entry of slots[slot].entries) {
          const stack = stacks?.[entry.visibleIndex];
          if (!stack) continue;
          const base = stack.base[index];
          const top = stack.top[index];
          if (base === null || top === null) continue;
          const yTop = y.map(base);
          const yBottom = y.map(top);
          const height = Math.abs(yBottom - yTop);
          if (!(height > 0.01)) continue;
          const x = barCenter - slotWidth / 2;
          const yPosition = Math.min(yTop, yBottom);
          bars.push({
            seriesIndex: entry.visibleIndex,
            id: entry.series.id,
            name: entry.series.name,
            tone: entry.series.tone,
            color: entry.series.color,
            index,
            base,
            top,
            x,
            y: yPosition,
            width: slotWidth,
            height,
            path: rectPath(
              {
                x,
                y: yPosition,
                width: slotWidth,
                height,
              },
              radius,
            ),
          });
        }
      }
    }
  }

  const isEmpty = length === 0 || !hasData;

  return {
    type,
    series,
    visible,
    labels,
    length,
    plot,
    width: Math.max(1, input.width),
    height: Math.max(1, input.height),
    rtl: input.rtl,
    domain,
    baselineY,
    yTicks,
    xTicks,
    xCenters,
    lines,
    bars,
    hasData,
    isEmpty,
    yForValue: (value) => y.map(value),
    nearestIndex: (x) => {
      if (xCenters.length === 0) return null;
      let best = 0;
      let distance = Math.abs(xCenters[0] - x);
      for (let index = 1; index < xCenters.length; index += 1) {
        const next = Math.abs(xCenters[index] - x);
        if (next < distance) {
          best = index;
          distance = next;
        }
      }
      return best;
    },
  };
}
