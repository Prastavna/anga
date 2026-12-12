import { describe, expect, it } from "vite-plus/test";
import { describeDrawing } from "../../../src/web/financial-chart/a11y.ts";
import {
  DRAWING_HIT_TOLERANCE,
  DrawingOverlayPrimitive,
  distanceToSegment,
  fibLevels,
  hitTestLayouts,
  horizontalPriceLine,
  layoutDrawing,
  layoutDrawings,
  normalizeDrawing,
  normalizeDrawingList,
  projectPoint,
  sameDrawing,
} from "../../../src/web/financial-chart/drawings.ts";
import type { DrawingMappers } from "../../../src/web/financial-chart/drawings.ts";
import type { Drawing } from "../../../src/web/financial-chart/types.ts";

const mappers: DrawingMappers = {
  timeToX: (time) => (time - 1_000) / 10,
  priceToY: (price) => 400 - price * 2,
};

const trend: Drawing = {
  id: "trend",
  type: "trendline",
  points: [
    { time: 1_100, price: 100 },
    { time: 1_300, price: 120 },
  ],
};

const fib: Drawing = {
  id: "fib",
  type: "fib",
  points: [
    { time: 1_100, price: 100 },
    { time: 1_300, price: 120 },
  ],
};

const level: Drawing = {
  id: "level",
  type: "horizontal",
  points: [{ time: 1_100, price: 80 }],
};

describe("drawing geometry", () => {
  it("places all Fibonacci ratios between the anchors", () => {
    const levels = fibLevels(trend.points[0], trend.points[1]);
    expect(levels.map((level) => level.ratio)).toEqual([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]);
    expect(levels.map((level) => level.label)).toEqual([
      "0%",
      "23.6%",
      "38.2%",
      "50%",
      "61.8%",
      "78.6%",
      "100%",
    ]);
    expect(levels[0].price).toBe(100);
    expect(levels[3].price).toBe(110);
    expect(levels.at(-1)!.price).toBe(120);
    expect(levels[1].price).toBeCloseTo(104.72, 2);
  });

  it("measures distance to a finite segment", () => {
    expect(distanceToSegment(25, 10, { x: 0, y: 0 }, { x: 50, y: 0 })).toBe(10);
    expect(distanceToSegment(-10, 0, { x: 0, y: 0 }, { x: 50, y: 0 })).toBe(10);
    expect(distanceToSegment(5, 0, { x: 5, y: 5 }, { x: 5, y: 5 })).toBe(5);
  });

  it("maps data points through the chart mappers", () => {
    expect(projectPoint({ time: 1_100, price: 100 }, mappers)).toEqual({ x: 10, y: 200 });
    expect(
      projectPoint({ time: 1_100, price: 100 }, { ...mappers, timeToX: () => null }),
    ).toBeNull();
    expect(
      projectPoint({ time: 1_100, price: 100 }, { ...mappers, priceToY: () => null }),
    ).toBeNull();
  });

  it("lays out trendlines, horizontal levels and Fibonacci levels", () => {
    const trendLayout = layoutDrawing(trend, mappers, 800);
    expect(trendLayout?.start).toEqual({ x: 10, y: 200 });
    expect(trendLayout?.end).toEqual({ x: 30, y: 160 });
    expect(trendLayout?.levels).toEqual([]);

    const levelLayout = layoutDrawing(level, mappers, 800);
    expect(levelLayout?.start).toEqual({ x: 0, y: 240 });
    expect(levelLayout?.end).toEqual({ x: 800, y: 240 });

    const fibLayout = layoutDrawing(fib, mappers, 800);
    expect(fibLayout?.levels.map((item) => Math.round(item.y * 100) / 100)).toEqual([
      200, 190.56, 184.72, 180, 175.28, 168.56, 160,
    ]);
    expect(fibLayout?.levels[3].label).toBe("50%");
  });

  it("uses non-linear price mapping for Fibonacci y coordinates", () => {
    const logMappers: DrawingMappers = {
      timeToX: (time) => time - 1_000,
      priceToY: (price) => 1_000 / price,
    };
    const layout = layoutDrawing(fib, logMappers, 800);
    expect(layout?.levels[1].y).toBeCloseTo(1_000 / 104.72, 5);
    expect(layout?.levels[6].y).toBeCloseTo(1_000 / 120, 5);
  });

  it("hit tests endpoints before bodies and respects tolerance", () => {
    const layouts = layoutDrawings([trend, fib, level], mappers, 800);
    const trendOnly = layoutDrawings([trend], mappers, 800);
    const start = hitTestLayouts(trendOnly, 10 + DRAWING_HIT_TOLERANCE, 200);
    expect(start).toMatchObject({ id: "trend", part: "start", cursorStyle: "grab" });

    const body = hitTestLayouts(trendOnly, 20, 180);
    expect(body?.id).toBe("trend");
    expect(body?.part).toBe("body");

    const fibLevel = hitTestLayouts(layouts, 20, 175.28);
    expect(fibLevel?.id).toBe("fib");
    expect(fibLevel?.part).toBe("body");

    const horizontal = hitTestLayouts(layouts, 400, 240);
    expect(horizontal?.id).toBe("level");

    expect(hitTestLayouts(layouts, 400, 20)).toBeNull();
  });

  it("describes every drawing type for the hidden list", () => {
    const options = {
      locale: "en-US",
      timeZone: "UTC",
      priceFormat: { type: "price" as const, precision: 2 },
    };
    expect(describeDrawing(trend, options)).toMatch(/^Trend line, .+ 100\.00 to .+ 120\.00$/);
    expect(describeDrawing(fib, options)).toMatch(/^Fibonacci retracement, /);
    expect(describeDrawing(level, options)).toMatch(/^Horizontal level, .+ 80\.00$/);
    expect(describeDrawing(level, options)).not.toContain(" to ");
    const twoPointLevel: Drawing = {
      ...level,
      points: [
        { time: 1_100, price: 80 },
        { time: 1_300, price: 90 },
      ],
    };
    expect(describeDrawing(twoPointLevel, options)).not.toContain(" to ");
  });
});

describe("drawing validation", () => {
  const anchor = { time: 1_100, price: 100 };

  it("rejects missing ids, unknown types, empty point lists and non-finite values", () => {
    expect(normalizeDrawing(null)).toBeNull();
    expect(normalizeDrawing({})).toBeNull();
    expect(normalizeDrawing({ id: "", type: "trendline", points: [anchor, anchor] })).toBeNull();
    expect(normalizeDrawing({ id: "x", type: "ray", points: [anchor] })).toBeNull();
    expect(normalizeDrawing({ id: "x", type: "trendline", points: [] })).toBeNull();
    expect(normalizeDrawing({ id: "x", type: "trendline", points: [anchor] })).toBeNull();
    expect(normalizeDrawing({ id: "x", type: "horizontal", points: [] })).toBeNull();
    expect(
      normalizeDrawing({ id: "x", type: "horizontal", points: [{ time: 1_100, price: NaN }] }),
    ).toBeNull();
    expect(
      normalizeDrawing({ id: "x", type: "horizontal", points: [{ time: Infinity, price: 1 }] }),
    ).toBeNull();
    expect(
      normalizeDrawing({ id: "x", type: "trendline", points: [anchor, { time: 1_200 }] }),
    ).toBeNull();
    expect(
      normalizeDrawing({
        id: "x",
        type: "trendline",
        points: [anchor, { time: 1_200, price: "101" }],
      }),
    ).toBeNull();
  });

  it("enforces the point count and clamps the width", () => {
    const horizontal = normalizeDrawing({
      id: "level",
      type: "horizontal",
      points: [
        { time: 1_100, price: 80 },
        { time: 1_300, price: 90 },
      ],
      width: 12,
    });
    expect(horizontal?.points).toEqual([{ time: 1_100, price: 80 }]);
    expect(horizontal?.width).toBe(4);

    const trendline = normalizeDrawing({
      id: "trend",
      type: "trendline",
      points: [anchor, { time: 1_200, price: 110 }, { time: 1_300, price: 120 }],
      width: 0,
    });
    expect(trendline?.points).toHaveLength(2);
    expect(trendline?.width).toBe(1);

    const fib = normalizeDrawing({
      id: "fib",
      type: "fib",
      points: [anchor, { time: 1_200, price: 110 }],
      color: "  ",
      label: 4,
    });
    expect(fib).toEqual({ id: "fib", type: "fib", points: fib!.points });
  });

  it("drops invalid list entries and keeps the last duplicate id", () => {
    const list = normalizeDrawingList([
      { id: "keep", type: "horizontal", points: [{ time: 1, price: 2 }] },
      { id: "bad", type: "horizontal", points: [{ time: 1, price: NaN }] },
      { id: "keep", type: "horizontal", points: [{ time: 1, price: 3 }], label: "newer" },
      null,
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: "keep", label: "newer" });
    expect(list[0].points[0].price).toBe(3);
    expect(normalizeDrawingList(undefined)).toEqual([]);
  });

  it("compares drawings without depending on object identity", () => {
    expect(
      sameDrawing(trend, { ...trend, points: trend.points.map((point) => ({ ...point })) }),
    ).toBe(true);
    expect(sameDrawing(trend, level)).toBe(false);
    expect(
      sameDrawing(trend, {
        ...trend,
        points: [trend.points[0], { time: 1_300, price: 121 }],
      }),
    ).toBe(false);
  });
});

describe("drawing edge geometry", () => {
  it("keeps Fibonacci levels ordered for reversed anchors", () => {
    const levels = fibLevels({ time: 1_300, price: 120 }, { time: 1_100, price: 100 });
    expect(levels.map((level) => level.ratio)).toEqual([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]);
    expect(levels[0].price).toBe(120);
    expect(levels.at(-1)!.price).toBe(100);
    expect(levels[3].price).toBe(110);
  });

  it("hit tests at exactly the tolerance and misses one pixel further", () => {
    const layouts = layoutDrawings([trend], mappers, 800);
    const start = layouts[0].start!;
    expect(hitTestLayouts(layouts, start.x + DRAWING_HIT_TOLERANCE, start.y)?.part).toBe("start");
    expect(hitTestLayouts(layouts, start.x - 3, start.y + 6)).toBeNull();
  });

  it("treats a zero-length trendline as a point", () => {
    const point: Drawing = {
      id: "dot",
      type: "trendline",
      points: [
        { time: 1_100, price: 100 },
        { time: 1_100, price: 100 },
      ],
    };
    const layout = layoutDrawing(point, mappers, 800);
    expect(layout?.start).toEqual(layout?.end);
    expect(hitTestLayouts([layout!], layout!.start!.x, layout!.start!.y)?.part).toBe("start");
    expect(distanceToSegment(5, 0, { x: 5, y: 5 }, { x: 5, y: 5 })).toBe(5);
  });

  it("lays out a horizontal level without a usable time coordinate", () => {
    const layout = layoutDrawing(
      level,
      { timeToX: () => null, priceToY: (price) => 400 - price * 2 },
      800,
    );
    expect(layout?.start).toEqual({ x: 0, y: 240 });
    expect(layout?.end).toEqual({ x: 800, y: 240 });
  });

  it("drops unmappable and non-finite coordinates instead of producing NaN", () => {
    expect(layoutDrawing(trend, { timeToX: () => null, priceToY: () => 200 }, 800)).toBeNull();
    expect(layoutDrawing(trend, { timeToX: () => NaN, priceToY: () => 200 }, 800)).toBeNull();
    expect(
      layoutDrawing(
        { ...trend, points: [{ time: NaN, price: 100 }, trend.points[1]] },
        mappers,
        800,
      ),
    ).toBeNull();

    const offscreen = layoutDrawing(
      trend,
      { timeToX: (time) => (time - 1_000) * -40, priceToY: (price) => -price * 2 },
      800,
    );
    expect(offscreen).not.toBeNull();
    expect(Number.isFinite(offscreen!.start!.x)).toBe(true);
    expect(Number.isFinite(offscreen!.end!.y)).toBe(true);
    expect(hitTestLayouts([offscreen!], Number.NaN, 10)).toBeNull();
  });

  it("builds a finite horizontal price line only for valid levels", () => {
    expect(horizontalPriceLine(trend, "#123456")).toBeNull();
    expect(
      horizontalPriceLine(
        { id: "bad", type: "horizontal", points: [{ time: 1, price: NaN }] },
        "#123456",
      ),
    ).toBeNull();
    expect(horizontalPriceLine({ ...level, width: 9 }, "#123456")).toMatchObject({
      price: 80,
      lineWidth: 4,
      lineStyle: 2,
    });
  });
});

describe("drawing primitive", () => {
  it("recomputes coordinates on attach and exposes top z-order", () => {
    const primitive = new DrawingOverlayPrimitive({
      getDrawings: () => [trend],
      getSelected: () => "trend",
      getDraft: () => null,
      getColor: () => "#123456",
    });
    const requests: number[] = [];
    primitive.attached({
      chart: {
        timeScale: () => ({ timeToCoordinate: (time) => mappers.timeToX(time) }),
        paneSize: () => ({ width: 800, height: 400 }),
      },
      series: { priceToCoordinate: (price) => mappers.priceToY(price) },
      requestUpdate: () => requests.push(1),
    });

    const views = primitive.paneViews() as Array<{ zOrder(): string; renderer(): unknown }>;
    expect(views).toHaveLength(1);
    expect(views[0].zOrder()).toBe("top");
    expect(views[0].renderer()).toBeTruthy();
    expect(requests.length).toBe(1);

    expect(primitive.hitTest(10, 200)).toMatchObject({
      externalId: "trend",
      zOrder: "top",
      cursorStyle: "grab",
    });
    expect(primitive.hitTest(400, 20)).toBeNull();
  });

  it("draws a line and Fibonacci labels without throwing", () => {
    const calls: string[] = [];
    const context = {
      save() {},
      restore() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      arc() {},
      fill() {},
      setLineDash() {},
      fillText(text: string) {
        calls.push(text);
      },
      strokeStyle: "",
      fillStyle: "",
      lineWidth: 1,
      lineJoin: "",
      lineCap: "",
      textBaseline: "",
      font: "",
    } as unknown as CanvasRenderingContext2D;

    const primitive = new DrawingOverlayPrimitive({
      getDrawings: () => [fib],
      getSelected: () => null,
      getDraft: () => null,
      getColor: () => "#123456",
    });
    primitive.attached({
      chart: {
        timeScale: () => ({ timeToCoordinate: (time) => mappers.timeToX(time) }),
        paneSize: () => ({ width: 800, height: 400 }),
      },
      series: { priceToCoordinate: (price) => mappers.priceToY(price) },
    });
    const view = (
      primitive.paneViews() as Array<{ renderer(): { draw(target: unknown): void } | null }>
    )[0];
    view.renderer()?.draw({
      useMediaCoordinateSpace: (callback: (scope: { context: CanvasRenderingContext2D }) => void) =>
        callback({ context }),
    });
    expect(calls).toHaveLength(7);
    expect(calls[0]).toBe("0% 100.00");
    expect(calls.at(-1)).toBe("100% 120.00");
  });
});
