/** Manifest fixture: a value, a target and one zone so every part renders. */
export const gaugeChartFixture = {
  label: "Capacity",
  value: 72,
  min: 0,
  max: 100,
  target: 80,
  valueLabel: "Used",
  zones: [{ from: 0, to: 60, tone: "gain" }],
  height: 220,
};
