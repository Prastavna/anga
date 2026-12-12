import type { ScatterGroup, ScatterPoint } from "../../src/web/chart/core/types.ts";

/** Deterministic scatter fixture with two groups and varied sizes. */
export const scatterChartPoints: ScatterPoint[] = [
  { id: "p1", label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
  { id: "p2", label: "Borealis", x: 28, y: 52, size: 60, group: "Stable" },
  { id: "p3", label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
  { id: "p4", label: "Delta", x: 64, y: 71, size: 90, group: "Watch" },
  { id: "p5", label: "Ember", x: 83, y: 44, size: 10, group: "Watch" },
];

export const scatterChartGroups: ScatterGroup[] = [
  { name: "Stable", tone: "series-1" },
  { name: "Watch", tone: "series-2" },
];

export const scatterChartFixture: Record<string, unknown> = {
  points: scatterChartPoints,
  groups: scatterChartGroups,
  xLabel: "Spend",
  yLabel: "Revenue",
  label: "Spend and revenue",
};
