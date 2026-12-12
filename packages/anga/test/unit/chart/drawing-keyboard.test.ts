import { afterEach, describe, expect, it } from "vite-plus/test";
import { AngaFinancialChart } from "../../../src/web/financial-chart/element.ts";
import { createFakeBridge, financialBars } from "../../fixtures/financial-chart.ts";
import type { FakeBridge, FakeProjection } from "../../fixtures/financial-chart.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

function projectionFor(bars: ReturnType<typeof financialBars>): FakeProjection {
  const start = bars[0].time;
  return {
    timeToX: (time) => 20 + ((time - start) / 60) * 40,
    xToTime: (x) => start + Math.round((x - 20) / 40) * 60,
    priceToY: (price) => 400 - price * 2,
    yToPrice: (y) => (400 - y) / 2,
  };
}

function usePriceRange(bridge: FakeBridge, from = 90, to = 110): void {
  const chart = bridge.chart as unknown as {
    priceScale?: (id: string) => { getVisibleRange(): { from: number; to: number } | null };
  };
  chart.priceScale = () => ({ getVisibleRange: () => ({ from, to }) });
}

async function createKeyboard() {
  const bars = financialBars(12);
  const bridge = createFakeBridge(projectionFor(bars));
  usePriceRange(bridge);
  const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
  element.bars = bars;
  element.label = "Price";
  element.editable = true;
  element.priceFormat = { type: "price", precision: 2 };
  element.engineFactory = async () => bridge;
  document.body.append(element);
  await element.updateComplete;
  await element.engineReady;
  await element.updateComplete;
  const canvas = element.shadowRoot?.querySelector('[part~="canvas"]') as HTMLElement;
  return { bars, bridge, element, canvas };
}

function press(target: Element, key: string): void {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      composed: true,
      cancelable: true,
    }),
  );
}

async function settle(element: AngaFinancialChart): Promise<void> {
  await element.updateComplete;
  await Promise.resolve();
  await element.updateComplete;
}

function liveText(element: AngaFinancialChart): string {
  return element.shadowRoot?.querySelector('[part="live"]')?.textContent ?? "";
}

describe("keyboard drawing", () => {
  it("makes the plot focusable only while editable and armed", async () => {
    const { element, canvas } = await createKeyboard();
    expect(canvas.hasAttribute("tabindex")).toBe(false);

    element.setDrawingTool("rectangle");
    await settle(element);
    expect(canvas.getAttribute("tabindex")).toBe("0");
    expect(canvas.getAttribute("aria-label")).toContain("drawing plot");

    element.setDrawingTool(null);
    await settle(element);
    expect(canvas.hasAttribute("tabindex")).toBe(false);
  });

  it("moves the cursor by bar and price step, and clamps at the ends", async () => {
    const { element, canvas, bars } = await createKeyboard();
    element.setDrawingTool("rectangle");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowRight");
    await settle(element);
    expect(element.getKeyboardCursor()?.time).toBe(bars[6].time);
    expect(element.getKeyboardCursor()?.price).toBe(100);

    press(canvas, "ArrowLeft");
    await settle(element);
    expect(element.getKeyboardCursor()?.time).toBe(bars[5].time);

    press(canvas, "ArrowUp");
    await settle(element);
    expect(element.getKeyboardCursor()?.price).toBe(100.5);

    press(canvas, "ArrowDown");
    press(canvas, "ArrowDown");
    await settle(element);
    expect(element.getKeyboardCursor()?.price).toBe(99.5);

    for (let index = 0; index < 20; index += 1) press(canvas, "ArrowLeft");
    await settle(element);
    expect(element.getKeyboardCursor()?.time).toBe(bars[0].time);

    for (let index = 0; index < 30; index += 1) press(canvas, "ArrowRight");
    await settle(element);
    expect(element.getKeyboardCursor()?.time).toBe(bars[11].time);
  });

  it("creates a one-point horizontal level with Enter", async () => {
    const { element, canvas } = await createKeyboard();
    const events: Array<{ action: string; type: string; points: number }> = [];
    element.addEventListener("drawing-change", (event) => {
      const detail = (
        event as CustomEvent<{ action: string; drawing: { type: string; points: unknown[] } }>
      ).detail;
      events.push({
        action: detail.action,
        type: detail.drawing.type,
        points: detail.drawing.points.length,
      });
    });
    element.setDrawingTool("horizontal");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowLeft");
    press(canvas, "ArrowUp");
    press(canvas, "Enter");
    await settle(element);

    const drawings = element.getDrawings();
    expect(drawings).toHaveLength(1);
    expect(drawings[0]).toMatchObject({ type: "horizontal" });
    expect(drawings[0].points).toHaveLength(1);
    expect(events.at(-1)).toEqual({ action: "create", type: "horizontal", points: 1 });
  });

  it("creates a two-point trendline after two Enters", async () => {
    const { element, canvas, bars } = await createKeyboard();
    element.setDrawingTool("trendline");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowRight");
    press(canvas, "Enter");
    await settle(element);
    expect(element.getDrawings()).toHaveLength(0);

    press(canvas, "ArrowRight");
    press(canvas, "ArrowUp");
    press(canvas, "Enter");
    await settle(element);

    const drawing = element.getDrawings()[0];
    expect(drawing.type).toBe("trendline");
    expect(drawing.points).toHaveLength(2);
    expect(drawing.points[0].time).toBe(bars[6].time);
    expect(drawing.points[1].time).toBe(bars[7].time);
    expect(drawing.points[1].price).toBeGreaterThan(drawing.points[0].price);
  });

  it("creates a three-point channel after three Enters", async () => {
    const { element, canvas, bars } = await createKeyboard();
    element.setDrawingTool("channel");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowRight");
    press(canvas, "Enter");
    press(canvas, "ArrowRight");
    press(canvas, "ArrowUp");
    press(canvas, "Enter");
    press(canvas, "ArrowRight");
    press(canvas, "ArrowUp");
    press(canvas, "Enter");
    await settle(element);

    const drawing = element.getDrawings()[0];
    expect(drawing.type).toBe("channel");
    expect(drawing.points).toHaveLength(3);
    expect(drawing.points[2].time).toBe(bars[8].time);
    expect(drawing.points[2].price).toBeGreaterThan(drawing.points[1].price);
  });

  it("walks Escape through cursor, draft, tool and selection", async () => {
    const { element, canvas } = await createKeyboard();
    element.addDrawing({
      id: "selected",
      type: "horizontal",
      points: [{ time: financialBars(1)[0].time, price: 100 }],
    });
    element.setDrawingTool("trendline");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowRight");
    press(canvas, "Enter");
    await settle(element);
    expect(element.getKeyboardCursor()).not.toBeNull();

    press(canvas, "Escape");
    await settle(element);
    expect(element.getKeyboardCursor()).toBeNull();
    expect(element.getDrawingTool()).toBe("trendline");

    press(canvas, "Escape");
    await settle(element);
    expect(element.getDrawingTool()).toBe("trendline");

    press(canvas, "Escape");
    await settle(element);
    expect(element.getDrawingTool()).toBeNull();
    expect(element.getSelectedDrawingId()).toBe("selected");

    press(canvas, "Escape");
    await settle(element);
    expect(element.getSelectedDrawingId()).toBeNull();
  });

  it("ignores drawing keys that start in a form control", async () => {
    const { element, canvas } = await createKeyboard();
    element.setDrawingTool("rectangle");
    await settle(element);
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();

    press(input, "ArrowRight");
    press(input, "Enter");
    await settle(element);

    expect(element.getKeyboardCursor()).toBeNull();
    expect(element.getDrawings()).toHaveLength(0);
    expect(canvas.hasAttribute("tabindex")).toBe(true);
  });

  it("announces the time, price and remaining points", async () => {
    const { element, canvas } = await createKeyboard();
    element.setDrawingTool("rectangle");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowRight");
    await settle(element);
    expect(liveText(element)).toContain("Cursor");
    expect(liveText(element)).toContain("2 points remaining");

    press(canvas, "Enter");
    await settle(element);
    expect(liveText(element)).toContain("1 point remaining");
  });

  it("returns a copy of the cursor for tests and authors", async () => {
    const { element, canvas } = await createKeyboard();
    element.setDrawingTool("rectangle");
    await settle(element);
    canvas.focus();
    press(canvas, "ArrowRight");
    await settle(element);

    const cursor = element.getKeyboardCursor();
    expect(cursor).not.toBeNull();
    cursor!.price = 1;
    expect(element.getKeyboardCursor()?.price).not.toBe(1);
  });

  it("keeps the last valid cursor and announces when mappers fail", async () => {
    const { element, canvas, bridge } = await createKeyboard();
    element.setDrawingTool("rectangle");
    await settle(element);
    canvas.focus();

    press(canvas, "ArrowRight");
    await settle(element);
    const before = element.getKeyboardCursor();

    bridge.chart.projection.timeToX = () => null;
    expect(() => press(canvas, "ArrowLeft")).not.toThrow();
    await settle(element);

    expect(element.getKeyboardCursor()).toEqual(before);
    expect(liveText(element)).toContain("Cursor unavailable");

    expect(() => press(canvas, "Enter")).not.toThrow();
  });
});
