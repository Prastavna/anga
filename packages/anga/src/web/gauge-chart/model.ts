/**
 * View model for the gauge chart element.
 *
 * Pure data only. This module turns the public props into the domain, the
 * normalised zones, the geometry, the ticks and the text. No DOM access, so the
 * server renderer and the unit tests agree with the client.
 */

import {
  gaugeDomain,
  gaugeGeometry,
  gaugeSummary,
  gaugeValue,
  gaugeValueText,
  type GaugeDomain,
  type GaugeGeometry,
  type GaugeTickMark,
  type GaugeZone,
  type GaugeZoneArc,
} from "../chart/core/gauge.ts";

export type { GaugeZone } from "../chart/core/gauge.ts";

export interface GaugeModelOptions {
  value: number;
  min: number;
  max: number;
  startAngle: number;
  endAngle: number;
  label: string;
  valueLabel: string;
  format: string;
  currency: string;
  locale: string;
  zones: readonly GaugeZone[] | undefined;
  target: number | null;
  showTarget: boolean;
  showTicks: boolean;
  tickCount: number;
  height: number;
  emptyText: string;
}

export interface GaugeModel {
  domain: GaugeDomain;
  /** Clamped value. */
  value: number;
  /** Position in the domain, from 0 to 1. */
  percent: number;
  empty: boolean;
  geometry: GaugeGeometry;
  zones: GaugeZoneArc[];
  ticks: GaugeTickMark[];
  /** Clamped target, or null. */
  target: number | null;
  targetAngle: number | null;
  valueText: string;
  caption: string;
  detail: string;
  summary: string;
  /** Full sentence for assistive technology. */
  description: string;
}

function text(value: string | undefined): string {
  return (value ?? "").trim();
}

/**
 * Build the view model for one render.
 *
 * A non-finite value is the empty state. The domain falls back to 0..100 when
 * `min` is not below `max`.
 */
export function buildGaugeModel(options: GaugeModelOptions): GaugeModel {
  const domain = gaugeDomain(options.min, options.max);
  const rawValue = Number(options.value);
  const empty = !Number.isFinite(rawValue);
  const value = gaugeValue(rawValue, domain);
  const geometry = gaugeGeometry({
    value,
    min: domain.min,
    max: domain.max,
    startAngle: options.startAngle,
    endAngle: options.endAngle,
    target: options.target,
    height: options.height,
    tickCount: options.tickCount,
    zones: options.zones,
  });
  const targetRaw = options.target === null ? null : Number(options.target);
  const target =
    targetRaw !== null && Number.isFinite(targetRaw) ? gaugeValue(targetRaw, domain) : null;
  const showTarget = options.showTarget && target !== null;
  const valueText = (item: number): string => gaugeValueText(item, options);
  const summary = gaugeSummary(rawValue, domain, {
    format: options.format,
    currency: options.currency,
    locale: options.locale,
    target,
    emptyText: options.emptyText || "No data",
    valueText,
  });
  const caption = text(options.label) || "Gauge";
  const detail = text(options.valueLabel);
  const zoneText = geometry.zoneArcs
    .map((zone, index) => {
      const name = text(zone.label) || `Zone ${index + 1}`;
      return `${name} ${valueText(zone.from)} to ${valueText(zone.to)}`;
    })
    .join("; ");
  const description = [caption, summary, zoneText.length > 0 ? `Zones: ${zoneText}.` : ""]
    .filter((part) => part.length > 0)
    .join(" ");

  return {
    domain,
    value,
    percent: (value - domain.min) / (domain.max - domain.min),
    empty,
    geometry,
    zones: geometry.zoneArcs,
    ticks: options.showTicks ? geometry.tickMarks : [],
    target,
    targetAngle: showTarget ? geometry.targetAngle : null,
    valueText: empty ? "" : valueText(value),
    caption,
    detail,
    summary,
    description,
  };
}
