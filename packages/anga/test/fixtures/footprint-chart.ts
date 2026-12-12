/** Manifest fixture: two bars with three price levels so cells and labels render. */
export const footprintChartFixture = {
  label: "Footprint",
  height: 240,
  interactive: true,
  bars: [
    {
      time: 1,
      levels: [
        { price: 102, bid: 3, ask: 4 },
        { price: 101, bid: 5, ask: 2 },
        { price: 100, bid: 2, ask: 6 },
      ],
    },
    {
      time: 2,
      levels: [
        { price: 102, bid: 6, ask: 3 },
        { price: 101, bid: 4, ask: 5 },
        { price: 100, bid: 3, ask: 4 },
      ],
    },
  ],
};
