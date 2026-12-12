import type { PieSlice } from "../../src/web/chart/core/types.ts";

/**
 * Deterministic pie fixture. One negative slice proves the legend and table
 * keep values that never reach the ring.
 */
export const pieChartData: PieSlice[] = [
  { id: "direct", label: "Direct", value: 42 },
  { id: "search", label: "Search", value: 28 },
  { id: "social", label: "Social", value: 18 },
  { id: "refund", label: "Refund", value: -4 },
];

export const pieChartFixture: Record<string, unknown> = {
  data: pieChartData,
  innerRadius: 0.6,
  centerLabel: "Sessions",
  label: "Traffic sources",
  locale: "en-US",
};
