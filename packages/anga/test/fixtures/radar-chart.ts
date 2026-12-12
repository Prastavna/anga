/** Manifest fixture: three axes and two series so polygons and labels render. */
export const radarChartFixture = {
  label: "Profile",
  axes: ["Speed", "Power", "Range"],
  series: [
    { id: "a", name: "Model A", data: [72, 88, 64] },
    { id: "b", name: "Model B", data: [90, 62, 82] },
  ],
  height: 240,
};
