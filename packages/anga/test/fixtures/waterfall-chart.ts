/** Manifest fixture: increase, decrease and total so bars and connectors render. */
export const waterfallChartFixture = {
  label: "Bridge",
  items: [
    { id: "start", label: "Revenue", value: 4200, type: "increase" },
    { id: "cost", label: "Cost", value: -1800, type: "decrease" },
    { id: "net", label: "Net", type: "total" },
  ],
  height: 320,
};
