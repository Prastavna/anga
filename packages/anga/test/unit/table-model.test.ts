import { describe, expect, it } from "vite-plus/test";
import { aggregateNumbers, windowForHeights } from "../../src/web/table/model.ts";

describe("aggregateNumbers", () => {
  it("sums, averages, and finds the extremes", () => {
    expect(aggregateNumbers([1, 2, 3], "sum")).toBe(6);
    expect(aggregateNumbers([1, 2, 3], "avg")).toBe(2);
    expect(aggregateNumbers([4, 1, 9], "min")).toBe(1);
    expect(aggregateNumbers([4, 1, 9], "max")).toBe(9);
    expect(aggregateNumbers([4, 1, 9], "count")).toBe(3);
  });

  it("handles empty input without inventing a value", () => {
    expect(aggregateNumbers([], "sum")).toBe(0);
    expect(aggregateNumbers([], "avg")).toBe("");
    expect(aggregateNumbers([], "min")).toBe("");
    expect(aggregateNumbers([], "max")).toBe("");
    expect(aggregateNumbers([], "count")).toBe(0);
  });

  it("trims floating-point noise", () => {
    expect(aggregateNumbers([0.1, 0.2], "sum")).toBe(0.3);
    expect(aggregateNumbers([1, 2], "avg")).toBe(1.5);
  });
});

describe("windowForHeights", () => {
  const heights = [40, 100, 40, 40, 40];

  it("windows over measured heights and reports spacer sizes", () => {
    // Offsets: 0, 40, 140, 180, 220, 260.
    expect(windowForHeights(heights, 0, 100, 1)).toEqual({
      start: 0,
      end: 3,
      top: 0,
      bottom: 80,
    });
    expect(windowForHeights(heights, 140, 100, 1)).toEqual({
      start: 1,
      end: 5,
      top: 40,
      bottom: 0,
    });
  });

  it("returns an empty window for no rows", () => {
    expect(windowForHeights([], 0, 100)).toEqual({
      start: 0,
      end: 0,
      top: 0,
      bottom: 0,
    });
  });
});
