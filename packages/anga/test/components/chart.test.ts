import { afterEach, describe, it } from "vite-plus/test";
import { AngaChart } from "../../src/web/chart/element.ts";
import type { ChartPointDetail, ChartSeriesToggleDetail } from "../../src/web/chart/element.ts";
import { chartManifest } from "../../src/web/chart/manifest.ts";
import { chartCase } from "../../scripts/ssr-cases/chart.ts";
import { chartFixture } from "../fixtures/chart.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function lineD(shadow: ShadowRoot): string {
  return shadow.querySelector('[part="line"] path')?.getAttribute("d") ?? "";
}

function labels(shadow: ShadowRoot, part: "axis" | "y-axis"): HTMLElement[] {
  return Array.from(
    shadow.querySelectorAll<HTMLElement>(
      `[part="${part}"] .axis-label, [part="${part}"] .y-axis-label`,
    ),
  );
}

function stubPlotRect(plot: HTMLElement, width = 640, height = 160): void {
  plot.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      width,
      height,
      toJSON: () => ({}),
    }) as DOMRect;
}

function captureDetails<T>(element: HTMLElement, name: string): T[] {
  const out: T[] = [];
  element.addEventListener(name, (event) => {
    out.push((event as CustomEvent<T>).detail);
  });
  return out;
}

describe("anga-chart", () => {
  it("shows an empty state, an accessible name and a hidden table", async () => {
    const host = await mount(`<anga-chart label="Revenue"></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    const empty = shadow.querySelector('[part="empty"]') as HTMLElement;
    const table = shadow.querySelector("table") as HTMLTableElement;

    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Revenue");
    expect(empty.hasAttribute("hidden")).toBe(false);
    expect(empty.textContent).toContain("No data");
    expect(table.classList.contains("visually-hidden")).toBe(true);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(shadow.querySelector('[part="line"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="y-axis"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("draws a path for a line chart with real axes", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    el.showGrid = true;
    await settle(host);

    expect(lineD(shadow).match(/M/g)).toHaveLength(1);
    expect(lineD(shadow)).toContain("L");
    expect(shadow.querySelectorAll('[part="bars"] path')).toHaveLength(0);
    expect(shadow.querySelector('[part="grid"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="axis"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="axis"]')?.textContent).toContain("Mon");
    expect(shadow.querySelector('[part="axis"]')?.textContent).toContain("Wed");
    expect(shadow.querySelectorAll('[part="y-axis"] .y-axis-label').length).toBeGreaterThan(1);
    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(3);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("keeps null gaps and aligns labels with the remaining points", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [1, Number.NaN, 3];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    expect(lineD(shadow).match(/M/g)).toHaveLength(2);
    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(3);
    expect(shadow.querySelectorAll("tbody tr")[1].textContent).toContain("No data");
    expect(shadow.querySelector('[part="axis"]')?.textContent).toContain("Wed");
    expect(labels(shadow, "axis")).toHaveLength(3);
  });

  it("draws one path for each bar", async () => {
    const host = await mount(`<anga-chart type="bar"></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [3, 5, 8, 2];
    el.labels = ["Q1", "Q2", "Q3", "Q4"];
    await settle(host);

    expect(shadow.querySelectorAll('[part="bars"] path')).toHaveLength(4);
    expect(shadow.querySelector('[part="line"]')?.hasAttribute("hidden")).toBe(true);
    expect(el.getAttribute("type")).toBe("bar");
  });

  it("draws area fills and a sparkline without axes", async () => {
    const host = await mount(`<anga-chart type="area" show-grid></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [2, 4, 3];
    el.labels = ["a", "b", "c"];
    await settle(host);
    expect(shadow.querySelectorAll('[part="area"] path')).toHaveLength(1);
    expect(shadow.querySelectorAll('[part="line"] path')).toHaveLength(1);

    el.type = "sparkline";
    await settle(host);
    expect(shadow.querySelector('[part="y-axis"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="axis"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="grid"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="legend"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelectorAll('[part="line"] path')).toHaveLength(1);
  });

  it("draws grouped and stacked bars from series", async () => {
    const host = await mount(`<anga-chart type="grouped-bar"></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    const series = [
      { id: "a", name: "A", data: [1, 2, 3] },
      { id: "b", name: "B", data: [3, 2, 1] },
    ];

    el.series = series;
    el.labels = ["x", "y", "z"];
    await settle(host);
    expect(shadow.querySelectorAll('[part="bars"] path')).toHaveLength(6);

    el.type = "stacked-bar";
    await settle(host);
    expect(shadow.querySelectorAll('[part="bars"] path')).toHaveLength(6);
  });

  it("lets series win over values and renders the legend", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [9, 9, 9];
    el.series = [
      { id: "cost", name: "Cost", data: [1, 2, 3] },
      { id: "sales", name: "Sales", data: [3, 2, 1] },
    ];
    el.labels = ["a", "b", "c"];
    await settle(host);

    expect(shadow.querySelectorAll('[part="line"] path')).toHaveLength(2);
    expect(shadow.querySelectorAll('[part="legend"] button')).toHaveLength(2);
    expect(shadow.querySelector("thead")?.textContent).toContain("Cost");
    expect(shadow.querySelector("thead")?.textContent).toContain("Sales");
  });

  it("toggles a series from a real legend button", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.series = [
      { id: "cost", name: "Cost", data: [1, 2, 3] },
      { id: "sales", name: "Sales", data: [3, 2, 1] },
    ];
    el.labels = ["a", "b", "c"];
    await settle(host);

    let detail: ChartSeriesToggleDetail | undefined;
    el.addEventListener("series-toggle", (event) => {
      detail = (event as CustomEvent<ChartSeriesToggleDetail>).detail;
    });

    const buttons = shadow.querySelectorAll<HTMLButtonElement>('[part="legend"] button');
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
    buttons[0].click();
    await settle(host);

    expect(detail).toEqual({ id: "cost", name: "Cost", hidden: true });
    expect(
      shadow
        .querySelectorAll<HTMLButtonElement>('[part="legend"] button')[0]
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(shadow.querySelectorAll('[part="line"] path')).toHaveLength(1);
    expect(el.series[0].data).toEqual([1, 2, 3]);
  });

  it("mirrors the x axis in a right-to-left subtree", async () => {
    const host = await mount(`<div dir="rtl"><anga-chart></anga-chart></div>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const ticks = labels(shadow, "axis");
    expect(ticks.length).toBeGreaterThan(1);
    const first = parseFloat(ticks[0].style.left);
    const last = parseFloat(ticks[ticks.length - 1].style.left);
    expect(first).toBeGreaterThan(last);
    const numbers = lineD(shadow).match(/-?\d+(?:\.\d+)?/g) ?? [];
    expect(Number(numbers[0])).toBeGreaterThan(Number(numbers[numbers.length - 2]));
  });

  it("uses the 640 px fallback and a real aspect ratio", async () => {
    const fallbackHost = await mount(`<anga-chart height="100"></anga-chart>`);
    const fallbackEl = fallbackHost.querySelector("anga-chart") as AngaChart;
    const fallbackSvg = shadowOf(fallbackEl).querySelector('[part="svg"]') as SVGElement;
    expect(fallbackSvg.getAttribute("viewBox")).toBe("0 0 640 100");

    const aspectHost = await mount(`<anga-chart height="100" aspect="2"></anga-chart>`);
    const aspectEl = aspectHost.querySelector("anga-chart") as AngaChart;
    const aspectSvg = shadowOf(aspectEl).querySelector('[part="svg"]') as SVGElement;
    expect(aspectSvg.getAttribute("viewBox")).toBe("0 0 200 100");
  });

  it("uses a measured width and height from the aspect ratio, then disconnects", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "ResizeObserver");
    const observer: {
      callback: ResizeObserverCallback | null;
      observed: Element | null;
      disconnected: boolean;
    } = { callback: null, observed: null, disconnected: false };
    class FakeResizeObserver {
      constructor(next: ResizeObserverCallback) {
        observer.callback = next;
      }
      observe(target: Element): void {
        observer.observed = target;
      }
      unobserve(): void {}
      disconnect(): void {
        observer.disconnected = true;
      }
    }
    Object.defineProperty(globalThis, "ResizeObserver", {
      configurable: true,
      writable: true,
      value: FakeResizeObserver,
    });

    try {
      const host = await mount(`<anga-chart height="100" aspect="2"></anga-chart>`);
      const el = host.querySelector("anga-chart") as AngaChart;
      const shadow = shadowOf(el);
      const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
      expect(observer.observed).toBe(plot);

      Object.defineProperty(plot, "clientWidth", { configurable: true, value: 300 });
      observer.callback?.(
        [{ target: plot, contentRect: { width: 300 } } as unknown as ResizeObserverEntry],
        {} as ResizeObserver,
      );
      await settle(host);

      const svg = shadow.querySelector('[part="svg"]') as SVGElement;
      expect(svg.getAttribute("viewBox")).toBe("0 0 300 150");
      const frame = shadow.querySelector('[part="frame"]') as HTMLElement;
      expect(frame.style.getPropertyValue("--anga-chart-height")).toBe("150px");

      el.remove();
      expect(observer.disconnected).toBe(true);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, "ResizeObserver", descriptor);
      else Reflect.deleteProperty(globalThis, "ResizeObserver");
    }
  });

  it("switches between static image and interactive application semantics", async () => {
    const host = await mount(`<anga-chart label="Revenue"></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    expect(plot.getAttribute("role")).toBeNull();
    expect(svg.getAttribute("role")).toBe("img");

    el.interactive = true;
    await settle(host);
    expect(plot.getAttribute("role")).toBe("application");
    expect(plot.getAttribute("tabindex")).toBe("0");
    expect(plot.getAttribute("aria-describedby")).toBeTruthy();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("role")).toBeNull();
  });

  it("moves the crosshair with the keyboard and announces the point", async () => {
    const host = await mount(`<anga-chart interactive></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const crosshair = shadow.querySelector('[part="crosshair"]') as SVGLineElement;
    const focusRing = shadow.querySelector('[part="focus-ring"]') as SVGCircleElement;
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    const live = shadow.querySelector('[part="status"]') as HTMLElement;
    const instructions = shadow.querySelector('[part="instructions"]') as HTMLElement;
    expect(live.getAttribute("aria-live")).toBe("polite");
    expect(instructions.textContent).toContain("arrows");
    expect(instructions.textContent).toContain("Page Up");
    expect(plot.getAttribute("aria-describedby")).toBe(instructions.id);

    plot.dispatchEvent(new Event("focus"));
    expect(crosshair.hasAttribute("hidden")).toBe(false);
    expect(focusRing.hasAttribute("hidden")).toBe(false);
    expect(live.textContent).toContain("Point 1 of 3");

    keydown(plot, "ArrowRight");
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Tue");
    expect(live.textContent).toContain("Point 2 of 3");

    keydown(plot, "End");
    expect(tooltip.textContent).toContain("Wed");
    expect(live.textContent).toContain("Point 3 of 3");

    keydown(plot, "Home");
    keydown(plot, "PageDown");
    expect(live.textContent).toContain("Point");
    keydown(plot, "PageUp");
    expect(live.textContent).toContain("Point");

    keydown(plot, "Escape");
    expect(tooltip.hasAttribute("hidden")).toBe(true);
    expect(crosshair.hasAttribute("hidden")).toBe(true);
    expect(focusRing.hasAttribute("hidden")).toBe(true);
    expect(live.textContent).toBe("");
  });

  it("pins the tooltip from pointer input and updates without a render", async () => {
    const host = await mount(`<anga-chart interactive></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    plot.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 640,
        bottom: 160,
        width: 640,
        height: 160,
        toJSON: () => ({}),
      }) as DOMRect;

    plot.dispatchEvent(new MouseEvent("pointerdown", { clientX: 620, bubbles: true }));
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Wed");

    const live = shadow.querySelector('[part="status"]') as HTMLElement;
    expect(live.textContent).toContain("Point 3 of 3");

    plot.dispatchEvent(new MouseEvent("pointerdown", { clientX: 620, bubbles: true }));
    expect(tooltip.hasAttribute("hidden")).toBe(true);
  });

  it("emits point-hover only on a point change and point-select on pointer select", async () => {
    const host = await mount(`<anga-chart interactive></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    stubPlotRect(plot);
    const hovers = captureDetails<ChartPointDetail>(el, "point-hover");
    const leaves = captureDetails<void>(el, "point-leave");
    const selects = captureDetails<ChartPointDetail>(el, "point-select");

    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, bubbles: true }));
    expect(hovers).toHaveLength(1);
    expect(hovers[0]).toMatchObject({
      seriesId: "series-0",
      seriesIndex: 0,
      dataIndex: 0,
      label: "Mon",
      value: 1,
      source: "pointer",
    });
    expect(hovers[0].x).toBeGreaterThan(0);
    expect(Number.isFinite(hovers[0].y)).toBe(true);

    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 110, bubbles: true }));
    expect(hovers).toHaveLength(1);

    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 620, bubbles: true }));
    expect(hovers).toHaveLength(2);
    expect(hovers[1].dataIndex).toBe(2);
    expect(hovers[1].label).toBe("Wed");

    plot.dispatchEvent(new MouseEvent("pointerleave", { bubbles: true }));
    expect(leaves).toHaveLength(1);

    plot.dispatchEvent(new MouseEvent("pointerdown", { clientX: 320, bubbles: true }));
    expect(hovers).toHaveLength(3);
    expect(hovers[2].dataIndex).toBe(1);
    expect(selects).toHaveLength(1);
    expect(selects[0]).toMatchObject({ dataIndex: 1, source: "pointer", value: 4 });

    plot.dispatchEvent(new MouseEvent("pointerdown", { clientX: 320, bubbles: true }));
    expect(selects).toHaveLength(1);
    expect(leaves).toHaveLength(2);
  });

  it("emits keyboard point-hover and point-select, and leave on Escape", async () => {
    const host = await mount(`<anga-chart interactive></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.series = [
      { id: "a", name: "A", data: [1, 2, 3] },
      { id: "b", name: "B", data: [3, 2, 1] },
    ];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const hovers = captureDetails<ChartPointDetail>(el, "point-hover");
    const selects = captureDetails<ChartPointDetail>(el, "point-select");
    const leaves = captureDetails<void>(el, "point-leave");

    plot.dispatchEvent(new Event("focus"));
    expect(hovers).toHaveLength(1);
    expect(hovers[0]).toMatchObject({ seriesId: "a", dataIndex: 0, source: "keyboard" });

    keydown(plot, "ArrowDown");
    expect(hovers).toHaveLength(2);
    expect(hovers[1]).toMatchObject({ seriesId: "b", seriesIndex: 1, dataIndex: 0 });

    keydown(plot, "ArrowDown");
    expect(hovers).toHaveLength(2);

    keydown(plot, "ArrowRight");
    expect(hovers).toHaveLength(3);
    expect(hovers[2].dataIndex).toBe(1);

    keydown(plot, "Enter");
    expect(selects).toHaveLength(1);
    expect(selects[0]).toMatchObject({ dataIndex: 1, source: "keyboard", seriesId: "b" });

    keydown(plot, "Escape");
    expect(leaves).toHaveLength(1);
  });

  it("updates the pointer overlay without requesting a Lit render", async () => {
    const host = await mount(`<anga-chart interactive></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    stubPlotRect(plot);
    const line = shadow.querySelector('[part="line"] path') as SVGPathElement;
    const before = line.getAttribute("d");
    let updates = 0;
    const original = el.requestUpdate.bind(el);
    el.requestUpdate = ((...args: Parameters<typeof original>) => {
      updates += 1;
      return original(...args);
    }) as typeof el.requestUpdate;

    plot.dispatchEvent(new MouseEvent("pointermove", { clientX: 320, bubbles: true }));

    expect(updates).toBe(0);
    expect(shadow.querySelector('[part="line"] path')).toBe(line);
    expect(line.getAttribute("d")).toBe(before);
    expect(shadow.querySelector('[part="crosshair"]')?.getAttribute("x1")).toBeTruthy();
    const dot = shadow.querySelector('[part="active-dot"]') as SVGCircleElement;
    expect(dot.hasAttribute("hidden")).toBe(false);
    expect(dot.getAttribute("cx")).toBeTruthy();
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Tue");

    keydown(plot, "ArrowRight");
    expect(updates).toBe(0);
    expect(tooltip.textContent).toContain("Wed");
  });

  it("passes series and index context to the table formatter and falls back on errors", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1200, 2400];
    el.labels = ["a", "b"];
    el.valueFormatter = (value, context) =>
      `${context.dataIndex}:${context.seriesId}:${context.seriesName}:${value}`;
    await settle(host);
    expect(shadow.querySelector("tbody")?.textContent).toContain("0:series-0::1200");
    expect(shadow.querySelector("tbody")?.textContent).toContain("1:series-0::2400");

    el.valueFormatter = () => {
      throw new Error("bad formatter");
    };
    await settle(host);
    expect(shadow.querySelector("tbody")?.textContent).toContain("1,200");
  });

  it("does not let HTML attributes set the formatter functions", async () => {
    const host = await mount(
      `<anga-chart value-formatter="window.alert(1)" label-formatter="x" tick-formatter="y"></anga-chart>`,
    );
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);
    el.values = [1200, 2400];
    await settle(host);

    expect(el.valueFormatter).toBeUndefined();
    expect(el.labelFormatter).toBeUndefined();
    expect(el.tickFormatter).toBeUndefined();
    expect(shadow.querySelector("tbody")?.textContent).toContain("1,200");
  });

  it("documents every rendered part and every token, and matches the fixture", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    for (const part of chartManifest.parts) {
      expect(
        shadow.querySelector(`[part~="${part.name}"]`),
        `documented part "${part.name}"`,
      ).toBeTruthy();
    }

    const styles = Array.isArray(AngaChart.styles) ? AngaChart.styles : [AngaChart.styles];
    const cssText = styles.map((style) => style.cssText).join("\n");
    for (const token of chartManifest.tokens) {
      expect(cssText, `documented token ${token.name}`).toContain(token.name);
    }
    expect(cssText).toContain("prefers-reduced-motion");
    expect(cssText).not.toMatch(/(^|[;\s])animation:/);

    for (const prop of chartManifest.props) {
      expect(chartFixture, `fixture prop ${prop.name}`).toHaveProperty(prop.name);
    }
    expect(chartCase.tag).toBe("anga-chart");
    expect(chartCase.contains).toContain('part="table"');
  });

  it("matches the manifest properties, attributes and reflection", () => {
    const properties = AngaChart.properties as Record<
      string,
      { attribute?: string | false; reflect?: boolean }
    >;
    for (const prop of chartManifest.props) {
      const lit = properties[prop.name];
      expect(lit, `manifest prop ${prop.name} is a Lit property`).toBeTruthy();
      const spec = prop as { attribute?: string | false; reflect?: boolean };
      const litAttribute = lit.attribute === false ? false : (lit.attribute ?? true);
      const manifestAttribute = spec.attribute === false ? false : (spec.attribute ?? true);
      expect(litAttribute, `${prop.name} attribute`).toBe(manifestAttribute);
      expect(Boolean(lit.reflect), `${prop.name} reflect`).toBe(Boolean(spec.reflect));
    }
  });

  it("formats values, labels and ticks with locale and functions", async () => {
    const host = await mount(`<anga-chart locale="en-US" format="compact"></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [1200, 2400];
    el.labels = ["jan", "feb"];
    await settle(host);
    expect(shadow.querySelector("tbody")?.textContent).toContain("1.2K");

    el.valueFormatter = (value) => `${value} units`;
    el.labelFormatter = (label) => label.toUpperCase();
    el.tickFormatter = (value) => `T${value}`;
    await settle(host);
    expect(shadow.querySelector("tbody")?.textContent).toContain("1200 units");
    expect(shadow.querySelector('[part="axis"]')?.textContent).toContain("JAN");
    expect(shadow.querySelector('[part="y-axis"] .y-axis-label')?.textContent).toContain("T");
  });

  it("shows loading and error states", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.loading = true;
    await settle(host);
    expect(shadow.querySelector('[part="loading"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);

    el.loading = false;
    el.error = "Cannot load data";
    await settle(host);
    expect(shadow.querySelector('[part="error"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="error"]')?.textContent).toContain("Cannot load data");

    el.error = "";
    el.values = [1, 2];
    await settle(host);
    expect(shadow.querySelector('[part="error"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });
});
