import { cleanup, render } from "@testing-library/react";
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
} from "../src/react/index.ts";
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

afterEach(cleanup);

describe("react chart adapters", () => {
  it("binds series data and forwards series-toggle", async () => {
    const seen: Array<{ id: string; hidden: boolean }> = [];
    const { container } = render(
      <Chart
        label="Revenue"
        labels={["A", "B"]}
        series={[{ id: "revenue", name: "Revenue", data: [1, 2] }]}
        onSeriesToggle={(event) => seen.push(event.detail)}
      />,
    );
    const element = container.querySelector("anga-chart") as AngaChart;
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
    expect(seen.at(-1)).toEqual({ id: "revenue", name: "Revenue", hidden: true });
  });

  it("binds pie, scatter and depth data", async () => {
    const { container } = render(
      <>
        <PieChart label="Allocation" data={[{ label: "Cash", value: 100 }]} />
        <ScatterChart label="Spend" points={[{ x: 1, y: 2, size: 3 }]} />
        <DepthChart label="Book" bids={[{ price: 1, size: 2 }]} asks={[{ price: 2, size: 3 }]} />
      </>,
    );
    const pie = container.querySelector("anga-pie-chart") as AngaPieChart;
    const scatter = container.querySelector("anga-scatter-chart") as AngaScatterChart;
    const depth = container.querySelector("anga-depth-chart") as AngaDepthChart;
    await Promise.all([flush(pie), flush(scatter), flush(depth)]);

    expect(pie.data).toHaveLength(1);
    expect(scatter.points[0]).toMatchObject({ x: 1, y: 2, size: 3 });
    expect(depth.bids[0]).toEqual({ price: 1, size: 2 });
    expect(depth.asks[0]).toEqual({ price: 2, size: 3 });
  });

  it("binds funnel stages and waterfall items", async () => {
    const { container } = render(
      <>
        <FunnelChart label="Funnel" stages={[{ id: "a", label: "Visitors", value: 100 }]} />
        <WaterfallChart
          label="Bridge"
          items={[{ id: "a", label: "Revenue", value: 10, type: "increase" }]}
        />
      </>,
    );
    const funnel = container.querySelector("anga-funnel-chart") as AngaFunnelChart;
    const waterfall = container.querySelector("anga-waterfall-chart") as AngaWaterfallChart;
    await Promise.all([flush(funnel), flush(waterfall)]);

    expect(funnel.stages[0].value).toBe(100);
    expect(waterfall.items[0].type).toBe("increase");
  });

  it("binds treemap data", async () => {
    const { container } = render(
      <TreemapChart
        label="Revenue"
        data={[{ label: "Retail", children: [{ label: "North", value: 420 }] }]}
      />,
    );
    const element = container.querySelector("anga-treemap-chart") as AngaTreemapChart;
    await flush(element);

    expect(element.data[0].label).toBe("Retail");
  });

  it("binds gauge value and target", async () => {
    const { container } = render(<GaugeChart label="Capacity" value={72} target={80} />);
    const element = container.querySelector("anga-gauge-chart") as AngaGaugeChart;
    await flush(element);

    expect(element.value).toBe(72);
    expect(element.target).toBe(80);
  });

  it("binds footprint bars", async () => {
    const { container } = render(
      <FootprintChart label="BTC" bars={[{ time: 1, levels: [{ price: 10, bid: 2, ask: 3 }] }]} />,
    );
    const element = container.querySelector("anga-footprint-chart") as AngaFootprintChart;
    await flush(element);

    expect(element.bars[0].levels[0]).toMatchObject({ price: 10, bid: 2, ask: 3 });
  });

  it("binds radar axes and series", async () => {
    const { container } = render(
      <RadarChart
        label="Profile"
        axes={["Speed", "Power", "Range"]}
        series={[{ id: "a", name: "A", data: [1, 2, 3] }]}
      />,
    );
    const element = container.querySelector("anga-radar-chart") as AngaRadarChart;
    await flush(element);

    expect(element.axes).toEqual(["Speed", "Power", "Range"]);
    expect(element.series[0].data).toEqual([1, 2, 3]);
  });

  it("binds heatmap rows, columns and cells", async () => {
    const { container } = render(
      <HeatmapChart label="Change" rows={["North"]} columns={["Q1", "Q2"]} values={[[1, null]]} />,
    );
    const element = container.querySelector("anga-heatmap-chart") as AngaHeatmapChart;
    await flush(element);

    expect(element.rows).toEqual(["North"]);
    expect(element.values[0]).toEqual([1, null]);
  });

  it("binds financial bars and drawing changes", async () => {
    const seen: string[] = [];
    const { container } = render(
      <FinancialChart
        label="AAPL"
        bars={[{ time: 1, open: 1, high: 2, low: 1, close: 2 }]}
        onDrawingChange={(event) => seen.push(event.detail.action)}
      />,
    );
    const element = container.querySelector("anga-financial-chart") as AngaFinancialChart;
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
    expect(seen.at(-1)).toBe("create");
  });
});
