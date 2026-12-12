import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  Chart,
  DepthChart,
  FinancialChart,
  FootprintChart,
  GaugeChart,
  TreemapChart,
  FunnelChart,
  WaterfallChart,
  HeatmapChart,
  PieChart,
  RadarChart,
  ScatterChart,
} from "../src/vue/index.ts";
import type { AngaChart } from "../src/web/chart/element.ts";
import type { AngaDepthChart } from "../src/web/depth-chart/element.ts";
import type { AngaFinancialChart } from "../src/web/financial-chart/element.ts";
import type { AngaFootprintChart } from "../src/web/footprint-chart/element.ts";
import type { AngaGaugeChart } from "../src/web/gauge-chart/element.ts";
import type { AngaTreemapChart } from "../src/web/treemap-chart/element.ts";
import type { AngaFunnelChart } from "../src/web/funnel-chart/element.ts";
import type { AngaWaterfallChart } from "../src/web/waterfall-chart/element.ts";
import type { AngaHeatmapChart } from "../src/web/heatmap-chart/element.ts";
import type { AngaPieChart } from "../src/web/pie-chart/element.ts";
import type { AngaRadarChart } from "../src/web/radar-chart/element.ts";
import type { AngaScatterChart } from "../src/web/scatter-chart/element.ts";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function flush(element: HTMLElement): Promise<void> {
  const update = (element as unknown as { updateComplete?: Promise<unknown> }).updateComplete;
  if (update) await update;
  await tick();
}

let active: VueWrapper | null = null;

afterEach(() => {
  active?.unmount();
  active = null;
});

describe("vue chart adapters", () => {
  it("binds series data and emits series-toggle", async () => {
    active = mount(Chart, {
      attachTo: document.body,
      props: {
        label: "Revenue",
        labels: ["A", "B"],
        series: [{ id: "revenue", name: "Revenue", data: [1, 2] }],
      },
    });
    const element = active.element as AngaChart;
    await flush(element);

    expect(element.label).toBe("Revenue");
    expect(element.series[0].data).toEqual([1, 2]);

    element.dispatchEvent(
      new CustomEvent("series-toggle", {
        detail: { id: "revenue", name: "Revenue", hidden: true },
        bubbles: true,
        composed: true,
      }),
    );
    await flush(element);
    expect(active.emitted("series-toggle")?.at(-1)?.[0]).toEqual({
      id: "revenue",
      name: "Revenue",
      hidden: true,
    });
  });

  it("binds pie, scatter and depth data", async () => {
    const pieWrapper = mount(PieChart, {
      attachTo: document.body,
      props: { label: "Allocation", data: [{ label: "Cash", value: 100 }] },
    });
    const scatterWrapper = mount(ScatterChart, {
      attachTo: document.body,
      props: { label: "Spend", points: [{ x: 1, y: 2, size: 3 }] },
    });
    const depthWrapper = mount(DepthChart, {
      attachTo: document.body,
      props: {
        label: "Book",
        bids: [{ price: 1, size: 2 }],
        asks: [{ price: 2, size: 3 }],
      },
    });
    const pie = pieWrapper.element as AngaPieChart;
    const scatter = scatterWrapper.element as AngaScatterChart;
    const depth = depthWrapper.element as AngaDepthChart;
    await Promise.all([flush(pie), flush(scatter), flush(depth)]);

    expect(pie.data).toHaveLength(1);
    expect(scatter.points[0]).toMatchObject({ x: 1, y: 2, size: 3 });
    expect(depth.bids[0]).toEqual({ price: 1, size: 2 });
    expect(depth.asks[0]).toEqual({ price: 2, size: 3 });

    pieWrapper.unmount();
    scatterWrapper.unmount();
    depthWrapper.unmount();
  });

  it("binds funnel stages and waterfall items", async () => {
    const funnelWrapper = mount(FunnelChart, {
      attachTo: document.body,
      props: { label: "Funnel", stages: [{ id: "a", label: "Visitors", value: 100 }] },
    });
    const waterfallWrapper = mount(WaterfallChart, {
      attachTo: document.body,
      props: {
        label: "Bridge",
        items: [{ id: "a", label: "Revenue", value: 10, type: "increase" }],
      },
    });
    const funnel = funnelWrapper.element as AngaFunnelChart;
    const waterfall = waterfallWrapper.element as AngaWaterfallChart;
    await Promise.all([flush(funnel), flush(waterfall)]);

    expect(funnel.stages[0].value).toBe(100);
    expect(waterfall.items[0].type).toBe("increase");

    funnelWrapper.unmount();
    waterfallWrapper.unmount();
  });

  it("binds treemap data", async () => {
    active = mount(TreemapChart, {
      attachTo: document.body,
      props: {
        label: "Revenue",
        data: [{ label: "Retail", children: [{ label: "North", value: 420 }] }],
      },
    });
    const element = active.element as AngaTreemapChart;
    await flush(element);

    expect(element.data[0].label).toBe("Retail");
  });

  it("binds gauge value and target", async () => {
    active = mount(GaugeChart, {
      attachTo: document.body,
      props: { label: "Capacity", value: 72, target: 80 },
    });
    const element = active.element as AngaGaugeChart;
    await flush(element);

    expect(element.value).toBe(72);
    expect(element.target).toBe(80);
  });

  it("binds footprint bars", async () => {
    active = mount(FootprintChart, {
      attachTo: document.body,
      props: {
        label: "BTC",
        bars: [{ time: 1, levels: [{ price: 10, bid: 2, ask: 3 }] }],
      },
    });
    const element = active.element as AngaFootprintChart;
    await flush(element);

    expect(element.bars[0].levels[0]).toMatchObject({ price: 10, bid: 2, ask: 3 });
  });

  it("binds radar axes and series", async () => {
    active = mount(RadarChart, {
      attachTo: document.body,
      props: {
        label: "Profile",
        axes: ["Speed", "Power", "Range"],
        series: [{ id: "a", name: "A", data: [1, 2, 3] }],
      },
    });
    const element = active.element as AngaRadarChart;
    await flush(element);

    expect(element.axes).toEqual(["Speed", "Power", "Range"]);
    expect(element.series[0].data).toEqual([1, 2, 3]);
  });

  it("binds heatmap rows, columns and cells", async () => {
    active = mount(HeatmapChart, {
      attachTo: document.body,
      props: {
        label: "Change",
        rows: ["North"],
        columns: ["Q1", "Q2"],
        values: [[1, null]],
      },
    });
    const element = active.element as AngaHeatmapChart;
    await flush(element);

    expect(element.rows).toEqual(["North"]);
    expect(element.values[0]).toEqual([1, null]);
  });

  it("binds financial bars and emits drawing-change", async () => {
    active = mount(FinancialChart, {
      attachTo: document.body,
      props: {
        label: "AAPL",
        bars: [{ time: 1, open: 1, high: 2, low: 1, close: 2 }],
      },
    });
    const element = active.element as AngaFinancialChart;
    await flush(element);

    expect(element.label).toBe("AAPL");
    expect(element.bars[0].close).toBe(2);

    element.dispatchEvent(
      new CustomEvent("drawing-change", {
        detail: {
          action: "create",
          drawing: { id: "d1", type: "horizontal", points: [{ time: 1, price: 2 }] },
        },
        bubbles: true,
        composed: true,
      }),
    );
    await flush(element);
    expect(active.emitted("drawing-change")?.at(-1)?.[0]).toMatchObject({ action: "create" });
  });
});
