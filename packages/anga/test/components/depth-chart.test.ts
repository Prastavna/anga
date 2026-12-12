import { afterEach, describe, expect, it } from "vite-plus/test";
import "../../src/web/depth-chart/element.ts";
import { AngaDepthChart } from "../../src/web/depth-chart/element.ts";
import { depthChartManifest } from "../../src/web/depth-chart/manifest.ts";
import { depthAsks, depthBids } from "../fixtures/depth-chart.ts";
import { cleanup, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const parts = [
  "root",
  "svg",
  "grid",
  "bid-area",
  "ask-area",
  "bid-line",
  "ask-line",
  "midline",
  "crosshair",
  "heatmap",
  "heatmap-cell",
  "heatmap-time-axis",
  "heatmap-mid",
  "heatmap-legend",
  "summary",
  "tooltip",
  "empty",
  "loading",
  "error",
  "table",
];

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

async function create(
  markup = `<anga-depth-chart></anga-depth-chart>`,
): Promise<{ el: AngaDepthChart; shadow: ShadowRoot }> {
  const host = await mount(markup);
  const el = host.querySelector("anga-depth-chart") as AngaDepthChart;
  return { el, shadow: shadowOf(el) };
}

async function fill(el: AngaDepthChart): Promise<void> {
  el.bids = [...depthBids];
  el.asks = [...depthAsks];
  el.midPrice = 100.5;
  await settle(document);
}

function mockPlot(shadow: ShadowRoot): HTMLElement {
  const plot = shadow.querySelector(".plot") as HTMLElement;
  plot.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 1000,
      bottom: 220,
      width: 1000,
      height: 220,
      toJSON: () => ({}),
    }) as DOMRect;
  return plot;
}

function axisPositions(shadow: ShadowRoot): number[] {
  return Array.from(shadow.querySelectorAll(".depth-axis span")).map((span) =>
    Number.parseFloat((span as HTMLElement).style.left),
  );
}

function stubFrames(): { frames: FrameRequestCallback[]; restore: () => void } {
  const frames: FrameRequestCallback[] = [];
  const original = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  }) as typeof requestAnimationFrame;
  return {
    frames,
    restore: () => {
      globalThis.requestAnimationFrame = original;
    },
  };
}

describe("anga-depth-chart", () => {
  it("reads the shared chart tokens and its depth tokens from CSS", () => {
    const cssText = AngaDepthChart.styles
      .map((style: { cssText: string }) => style.cssText)
      .join("\n");
    for (const token of depthChartManifest.tokens) {
      expect(cssText, token.name).toContain(token.name);
    }
    expect(cssText).toContain("--anga-chart-bid");
    expect(cssText).toContain("--anga-chart-ask");
    expect(cssText).toContain("--anga-chart-depth-line-width");
  });

  it("keeps the manifest in step with the element", () => {
    const properties = AngaDepthChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean; type?: { name?: string } }
    >;
    const manifestProps = depthChartManifest.props as ReadonlyArray<{
      name: string;
      type: string;
      attribute?: string | false;
      reflect?: boolean;
    }>;
    const names = manifestProps.map((prop) => prop.name);
    expect(Object.keys(properties).sort()).toEqual([...names].sort());

    for (const prop of manifestProps) {
      const lit = properties[prop.name];
      expect(lit, prop.name).toBeTruthy();
      const litAttr = lit.attribute === false ? false : (lit.attribute ?? true);
      const manifestAttr = prop.attribute === false ? false : (prop.attribute ?? true);
      expect(litAttr, `${prop.name} attribute`).toBe(manifestAttr);
      expect(Boolean(lit.reflect), `${prop.name} reflect`).toBe(Boolean(prop.reflect));
      const type = lit.type?.name?.toLowerCase();
      if (type) expect(type, `${prop.name} type`).toBe(prop.type);
    }

    const element = document.createElement("anga-depth-chart") as AngaDepthChart;
    expect(element.summaryLevels).toBe(5);
    expect(element.pricePrecision).toBe(2);
    expect(element.quantityPrecision).toBe(3);
    expect(element.showSpread).toBe(true);
    expect(element.bids).toEqual([]);
    expect(element.asks).toEqual([]);
    expect([...parts].sort()).toEqual(depthChartManifest.parts.map((part) => part.name).sort());
    expect(
      Object.getOwnPropertyDescriptor(AngaDepthChart.prototype, "update"),
      "update must not shadow Lit's lifecycle",
    ).toBeUndefined();
    expect(typeof element.setBook).toBe("function");
    expect(typeof element.setLevels).toBe("function");
  });

  it("renders every documented part, a static image, a summary and a hidden table", async () => {
    const { el, shadow } = await create();
    await fill(el);

    for (const part of parts) {
      expect(shadow.querySelector(`[part~="${part}"]`), `part=${part}`).toBeTruthy();
    }

    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Order book depth");
    expect(svg.getAttribute("aria-describedby")).toBe("anga-depth-chart-caption");
    expect(svg.getAttribute("viewBox")).toBe("0 0 1000 220");
    expect(svg.querySelector("text")).toBeNull();

    const axis = shadow.querySelector(".depth-axis") as HTMLElement;
    expect(axis.tagName).toBe("DIV");
    expect(axis.querySelectorAll("span").length).toBeGreaterThan(1);
    expect(axis.getAttribute("aria-hidden")).toBe("true");

    const bidLine = shadow.querySelector('[part="bid-line"]') as SVGPathElement;
    const askLine = shadow.querySelector('[part="ask-line"]') as SVGPathElement;
    const bidArea = shadow.querySelector('[part="bid-area"]') as SVGPathElement;
    const askArea = shadow.querySelector('[part="ask-area"]') as SVGPathElement;
    expect(bidLine.getAttribute("d")).toMatch(/^M/);
    expect(askLine.getAttribute("d")).toMatch(/^M/);
    expect(bidArea.getAttribute("d")).toMatch(/Z$/);
    expect(askArea.getAttribute("d")).toMatch(/Z$/);
    expect(bidLine.getAttribute("d")).not.toBe(askLine.getAttribute("d"));

    const summary = shadow.querySelector('[part="summary"]') as HTMLElement;
    expect(summary.hasAttribute("hidden")).toBe(false);
    expect(summary.textContent).toContain("Mid");
    expect(summary.textContent).toContain("100.50");
    expect(summary.textContent).toContain("Spread");
    expect(summary.textContent).toContain("1.00");

    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    expect(table.classList.contains("visually-hidden")).toBe(true);
    expect(table.querySelectorAll("thead th")).toHaveLength(4);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(8);
    expect(table.querySelector("caption")?.id).toBe("anga-depth-chart-caption");
    expect(table.querySelector("caption")?.textContent).toContain(
      "Showing up to 5 levels per side, nearest the mid",
    );
    expect(table.textContent).toContain("Bid");
    expect(table.textContent).toContain("Ask");
    expect(table.textContent).toContain("98.50");
    expect(table.textContent).toContain("102.50");

    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="loading"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="error"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("keeps the aria-describedby target inside the shadow root and falls back from an empty label", async () => {
    const { el, shadow } = await create();
    el.label = "   ";
    await fill(el);

    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    const id = svg.getAttribute("aria-describedby");
    expect(id).toBeTruthy();
    const target = shadow.querySelector(`#${id}`);
    expect(target).toBeTruthy();
    expect(target?.tagName).toBe("CAPTION");
    expect(target?.closest('[part="table"]')).toBeTruthy();
    expect(svg.getAttribute("aria-label")).toBe("Order book depth");
    expect(target?.textContent).toContain("Order book depth");

    el.label = "Book";
    await settle(document);
    expect(svg.getAttribute("aria-label")).toBe("Book");
    expect(shadow.querySelector(`#${id}`)?.textContent).toContain("Book");
  });

  it("caps the hidden table per side nearest the mid at the default and a custom cap", async () => {
    const { el, shadow } = await create();
    el.bids = Array.from({ length: 7 }, (_, index) => ({
      price: 100 - index * 0.5,
      size: index + 1,
    }));
    el.asks = Array.from({ length: 7 }, (_, index) => ({
      price: 101 + index * 0.5,
      size: index + 1,
    }));
    await settle(document);

    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    expect(table.querySelectorAll("tbody tr")).toHaveLength(10);
    expect(table.querySelector("caption")?.textContent).toContain("up to 5 levels per side");
    expect(table.textContent).toContain("100.00");
    expect(table.textContent).not.toContain("97.50");

    el.summaryLevels = 2;
    await settle(document);
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(4);
    expect(rows.map((row) => row.querySelector("th")?.textContent)).toEqual([
      "Bid",
      "Ask",
      "Bid",
      "Ask",
    ]);
    expect(rows[0].querySelectorAll("td")[0].textContent).toBe("100.00");
    expect(rows[1].querySelectorAll("td")[0].textContent).toBe("101.00");
    expect(rows[3].querySelectorAll("td")[0].textContent).toBe("101.50");
    expect(table.querySelector("caption")?.textContent).toContain("up to 2 levels per side");
    expect(table.querySelector("caption")?.textContent).toContain("nearest the mid");
  });

  it("keeps every level when summaryLevels is zero and applies maxLevels first", async () => {
    const { el, shadow } = await create();
    el.summaryLevels = 0;
    el.maxLevels = 2;
    await fill(el);

    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    expect(table.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(table.querySelector("caption")?.textContent).toContain("Showing all levels per side");
    expect(table.textContent).not.toContain("99.00");
    expect(table.textContent).not.toContain("102.00");

    el.maxLevels = 0;
    el.summaryLevels = Number.POSITIVE_INFINITY;
    await settle(document);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(8);
    expect(table.querySelector("caption")?.textContent).toContain("Showing all levels per side");
  });

  it("handles a one-sided book and an empty book in the table and caption", async () => {
    const { el, shadow } = await create();
    el.bids = [...depthBids];
    el.asks = [];
    await settle(document);

    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(4);
    expect(rows.every((row) => row.querySelector("th")?.textContent === "Bid")).toBe(true);
    expect(table.textContent).not.toContain("Ask");
    expect(table.querySelector("caption")?.textContent).not.toContain("No levels");
    expect(shadow.querySelector('[part="ask-line"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="bid-line"]')?.hasAttribute("hidden")).toBe(false);

    el.bids = [];
    await settle(document);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(table.querySelector("caption")?.textContent).toContain("No levels.");
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("formats prices and quantities with explicit precision", async () => {
    const { el, shadow } = await create();
    el.pricePrecision = 1;
    el.quantityPrecision = 2;
    await fill(el);

    const summary = shadow.querySelector('[part="summary"]') as HTMLElement;
    expect(summary.textContent).toContain("100.5");

    const first = shadow.querySelector("tbody tr") as HTMLTableRowElement;
    const cells = first.querySelectorAll("td");
    expect(cells[0].textContent).toBe("100.0");
    expect(cells[1].textContent).toBe("2.00");
    expect(cells[2].textContent).toBe("2.00");
  });

  it("hides the spread summary and band when showSpread is off", async () => {
    const { el, shadow } = await create();
    el.showSpread = false;
    await fill(el);

    const items = shadow.querySelectorAll('[part="summary"] .summary-item');
    expect(items).toHaveLength(2);
    expect(items[1].hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector(".spread-band")?.hasAttribute("hidden")).toBe(true);
    const visible = shadow.querySelector('[part="summary"] .summary-item:not([hidden])');
    expect(visible?.textContent).not.toContain("Spread");
  });

  it("announces only the summary through a polite live region when live is on", async () => {
    const { el, shadow } = await create();
    await fill(el);

    const summary = shadow.querySelector('[part="summary"]') as HTMLElement;
    expect(summary.hasAttribute("aria-live")).toBe(false);
    expect(summary.getAttribute("role")).toBeNull();

    el.live = true;
    await settle(document);

    expect(summary.getAttribute("role")).toBe("status");
    expect(summary.getAttribute("aria-live")).toBe("polite");
    expect(summary.getAttribute("aria-atomic")).toBe("true");
    expect(shadow.querySelector('[part="tooltip"]')?.hasAttribute("aria-live")).toBe(false);
    expect(shadow.querySelector('[part="table"]')?.hasAttribute("aria-live")).toBe(false);
    expect(
      Array.from(shadow.querySelectorAll("[aria-live]")).map((node) => node.getAttribute("part")),
    ).toEqual(["summary"]);
  });

  it("snaps the crosshair to the nearest price and fills the tooltip", async () => {
    const { el, shadow } = await create();
    await fill(el);
    const plot = mockPlot(shadow);

    // 100.95 lies nearer the 101 ask than the 100 bid.
    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 612.5, bubbles: true }));
    await settle(document);

    const crosshair = shadow.querySelector('[part="crosshair"]') as HTMLElement;
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    expect(crosshair.hasAttribute("hidden")).toBe(false);
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Ask");
    expect(tooltip.textContent).toContain("101.00");
    expect(tooltip.textContent).toContain("1.500");
    expect(tooltip.textContent).toContain("15.0%");
    expect(crosshair.querySelectorAll("line")).toHaveLength(2);

    plot.dispatchEvent(new MouseEvent("pointerleave", { bubbles: true }));
    await settle(document);
    expect(crosshair.hasAttribute("hidden")).toBe(true);
    expect(tooltip.hasAttribute("hidden")).toBe(true);
  });

  it("mirrors the price axis and the crosshair in a right-to-left subtree", async () => {
    const { el, shadow } = await create(`<anga-depth-chart dir="rtl"></anga-depth-chart>`);
    await fill(el);

    const bidLine = shadow.querySelector('[part="bid-line"]') as SVGPathElement;
    const askLine = shadow.querySelector('[part="ask-line"]') as SVGPathElement;
    expect(bidLine.getAttribute("d")?.startsWith("M1000,")).toBe(true);
    expect(askLine.getAttribute("d")?.startsWith("M375,")).toBe(true);

    const positions = axisPositions(shadow);
    expect(positions.length).toBeGreaterThan(1);
    expect(positions[0]).toBeGreaterThan(positions[positions.length - 1]);

    const band = shadow.querySelector(".spread-band") as SVGRectElement;
    expect(band.hasAttribute("hidden")).toBe(false);
    expect(Number(band.getAttribute("width"))).toBeGreaterThan(0);

    const plot = mockPlot(shadow);
    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 387.5, bubbles: true }));
    await settle(document);
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Ask");
    expect(tooltip.textContent).toContain("101.00");
  });

  it("aligns price-axis labels at both edges in either direction", async () => {
    const { el, shadow } = await create();
    el.bids = [{ price: 100, size: 1 }];
    el.asks = [{ price: 110, size: 1 }];
    el.pricePrecision = 0;
    await settle(document);

    let spans = Array.from(shadow.querySelectorAll(".depth-axis span"));
    expect(spans[0].getAttribute("data-align")).toBe("start");
    expect(spans[spans.length - 1].getAttribute("data-align")).toBe("end");

    el.dir = "rtl";
    el.requestUpdate();
    await settle(document);
    spans = Array.from(shadow.querySelectorAll(".depth-axis span"));
    expect(spans[0].getAttribute("data-align")).toBe("end");
    expect(spans[spans.length - 1].getAttribute("data-align")).toBe("start");
  });

  it("ignores a non-finite midPrice override", async () => {
    const { el, shadow } = await create();
    el.bids = [...depthBids];
    el.asks = [...depthAsks];
    el.midPrice = Number.POSITIVE_INFINITY;
    await settle(document);

    expect(shadow.querySelector('[part="summary"]')?.textContent).toContain("100.50");
    expect(shadow.textContent).not.toContain("NaN");
    const bidLine = shadow.querySelector('[part="bid-line"]') as SVGPathElement;
    expect(bidLine.getAttribute("d")).not.toContain("NaN");
  });

  it("shows the empty, loading and error states", async () => {
    const { el, shadow } = await create();
    const empty = shadow.querySelector('[part="empty"]') as HTMLElement;
    const loading = shadow.querySelector('[part="loading"]') as HTMLElement;
    const error = shadow.querySelector('[part="error"]') as HTMLElement;

    expect(empty.hasAttribute("hidden")).toBe(false);
    expect(empty.textContent).toContain("No order book data");
    expect(shadow.querySelector('[part="svg"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="summary"]')?.hasAttribute("hidden")).toBe(true);

    el.loading = true;
    await settle(document);
    expect(loading.hasAttribute("hidden")).toBe(false);
    expect(empty.hasAttribute("hidden")).toBe(true);
    expect(error.hasAttribute("hidden")).toBe(true);

    el.loading = false;
    el.error = "Feed unavailable";
    await settle(document);
    expect(error.hasAttribute("hidden")).toBe(false);
    expect(error.textContent).toContain("Feed unavailable");
    expect(empty.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="svg"]')?.hasAttribute("hidden")).toBe(true);

    el.error = "   ";
    await settle(document);
    expect(error.hasAttribute("hidden")).toBe(true);
    expect(empty.hasAttribute("hidden")).toBe(false);

    el.error = "";
    el.bids = [...depthBids];
    el.asks = [...depthAsks];
    await settle(document);
    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    expect(table.querySelectorAll("tbody tr")).toHaveLength(8);

    el.loading = true;
    await settle(document);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(table.querySelector("caption")?.textContent).toContain("Loading order book.");

    el.loading = false;
    el.error = "Feed down";
    await settle(document);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(table.querySelector("caption")?.textContent).toContain("Order book unavailable.");
  });

  it("survives crossed, duplicate, zero, negative, NaN and missing levels", async () => {
    const { el, shadow } = await create();
    el.bids = [
      { price: 106, size: 1 },
      { price: 100, size: 0 },
      { price: 100, size: 2 },
      { price: 99, size: -5 },
      { price: Number.NaN, size: 1 },
    ];
    el.asks = [{ price: 104, size: 2 }];
    await settle(document);

    expect(shadow.textContent).not.toContain("NaN");
    expect(shadow.textContent).not.toContain("Infinity");
    const summary = shadow.querySelector('[part="summary"]') as HTMLElement;
    expect(summary.textContent).toContain("0.00");
    expect(shadow.querySelector('[part="bid-line"]')?.hasAttribute("hidden")).toBe(false);

    el.bids = [{ price: Number.NaN, size: 1 }];
    el.asks = [{ price: Number.POSITIVE_INFINITY, size: 1 }];
    await settle(document);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="summary"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.textContent).not.toContain("NaN");

    (el as unknown as { bids: unknown }).bids = undefined;
    (el as unknown as { asks: unknown }).asks = null;
    await settle(document);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("coalesces setBook into one frame, then refreshes summary, table and axis", async () => {
    const { el, shadow } = await create();
    await fill(el);
    el.midPrice = 0;
    await settle(document);

    const bidLine = shadow.querySelector('[part="bid-line"]') as SVGPathElement;
    const askLine = shadow.querySelector('[part="ask-line"]') as SVGPathElement;
    const summary = shadow.querySelector('[part="summary"]') as HTMLElement;
    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    const axis = shadow.querySelector(".depth-axis") as HTMLElement;
    const beforeBid = bidLine.getAttribute("d");
    const beforeAsk = askLine.getAttribute("d");
    const beforeSummary = summary.textContent;
    const beforeRows = table.querySelectorAll("tbody tr").length;
    const beforeAxis = axis.textContent;

    const { frames, restore } = stubFrames();
    try {
      el.setBook(
        [
          { price: 100, size: 4 },
          { price: 99, size: 8 },
        ],
        [{ price: 103, size: 3 }],
      );
      el.setBook(
        [
          { price: 100, size: 6 },
          { price: 99, size: 9 },
        ],
        [{ price: 103, size: 5 }],
      );

      expect(frames).toHaveLength(1);
      expect(bidLine.getAttribute("d")).toBe(beforeBid);

      frames[0](0);

      expect(bidLine.getAttribute("d")).not.toBe(beforeBid);
      expect(askLine.getAttribute("d")).not.toBe(beforeAsk);
      expect(summary.textContent).toBe(beforeSummary);
      expect(table.querySelectorAll("tbody tr")).toHaveLength(beforeRows);
    } finally {
      restore();
    }

    await wait(300);
    await settle(document);

    expect(summary.textContent).toContain("101.50");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(3);
    expect(table.textContent).toContain("103.00");
    expect(axis.textContent).not.toBe(beforeAxis);
    expect(axis.textContent).toContain("103.00");
  });

  it("treats setLevels as an alias and throttles the live refresh", async () => {
    const { el, shadow } = await create();
    await fill(el);
    el.midPrice = 0;
    el.live = true;
    await settle(document);

    const summary = shadow.querySelector('[part="summary"]') as HTMLElement;
    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;
    const beforeSummary = summary.textContent;
    const beforeRows = table.querySelectorAll("tbody tr").length;
    expect(summary.getAttribute("aria-live")).toBe("polite");

    const { frames, restore } = stubFrames();
    try {
      el.setLevels([{ price: 100, size: 1 }], [{ price: 105, size: 2 }]);
      expect(frames).toHaveLength(1);
      frames[0](0);
      expect(summary.textContent).toBe(beforeSummary);
      expect(table.querySelectorAll("tbody tr")).toHaveLength(beforeRows);
    } finally {
      restore();
    }

    await wait(300);
    await settle(document);
    expect(summary.textContent).toContain("102.50");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(shadow.querySelector('[part="tooltip"]')?.hasAttribute("aria-live")).toBe(false);
  });

  it("re-snaps an active crosshair after a streamed refresh", async () => {
    const { el, shadow } = await create();
    await fill(el);
    el.midPrice = 0;
    await settle(document);

    const plot = mockPlot(shadow);
    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 375, bubbles: true }));
    await settle(document);
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Bid");

    const { frames, restore } = stubFrames();
    try {
      el.setBook([], [{ price: 105, size: 2 }]);
      frames[0](0);
    } finally {
      restore();
    }

    await wait(300);
    await settle(document);
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Ask");
    expect(tooltip.textContent).toContain("105.00");
  });
});
