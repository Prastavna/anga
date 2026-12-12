/** Manifest fixture: three stages so labels, values and conversions render. */
export const funnelChartFixture = {
  label: "Funnel",
  stages: [
    { id: "visit", label: "Visitors", value: 12000 },
    { id: "signup", label: "Sign-ups", value: 4200 },
    { id: "paid", label: "Paid", value: 900 },
  ],
  height: 320,
};
