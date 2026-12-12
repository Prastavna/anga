/** Manifest fixture: a nested tree so parents, leaves and the legend render. */
export const treemapChartFixture = {
  label: "Revenue",
  interactive: true,
  data: [
    {
      label: "Retail",
      children: [
        { label: "North", value: 420 },
        { label: "South", value: 280 },
      ],
    },
    {
      label: "Wholesale",
      children: [
        { label: "Partners", value: 310 },
        { label: "Direct", value: 160 },
      ],
    },
  ],
};
