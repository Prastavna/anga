import {
  areaSeries,
  depthAsks,
  depthBids,
  depthHistory,
  donutSlices,
  financialBars,
  footprintBars,
  funnelStages,
  groupedBarSeries,
  heatmapColumns,
  heatmapRows,
  heatmapValues,
  radarAxes,
  radarSeries,
  treemapData,
  waterfallItems,
  monthLabels,
  pieSlices,
  quarterlyLabels,
  revenueSeries,
  rightAxisSeries,
  stackedAreaSeries,
  scatterGroups,
  scatterPoints,
  sparklineValues,
  stackedBarSeries,
} from "./fixtures.ts";

/**
 * One named fixture. The screenshot target is `#fixture`, so `width` and
 * `height` fix the captured box. A case may set a theme or direction; the
 * runtime applies it to the fixture before anything renders.
 */
export interface VisualCase {
  width: number;
  height: number;
  theme?: "dark";
  dir?: "rtl";
  render(root: HTMLElement): void;
}

/** The subset of chart properties the fixtures set. */
interface ChartHost extends HTMLElement {
  labels: string[];
  series: unknown[];
  values: (number | null)[];
  type: string;
  height: number;
  showGrid: boolean;
  locale: string;
}

interface PieHost extends HTMLElement {
  data: unknown[];
  innerRadius: number;
  height: number;
  centerLabel: string;
}

interface ScatterHost extends HTMLElement {
  points: unknown[];
  groups: unknown[];
  height: number;
}

interface DepthHost extends HTMLElement {
  bids: unknown[];
  asks: unknown[];
  height: number;
  heatmap: boolean;
  setBookHistory(history: unknown[]): void;
}

interface FinancialHost extends HTMLElement {
  bars: unknown[];
  volume: unknown;
  height: number;
}

interface HeatmapHost extends HTMLElement {
  rows: string[];
  columns: string[];
  values: (number | null)[][];
  height: number;
}

interface RadarHost extends HTMLElement {
  axes: string[];
  series: unknown[];
  height: number;
}

interface FootprintHost extends HTMLElement {
  bars: unknown[];
  height: number;
}

function heading(root: HTMLElement, text: string): void {
  const title = document.createElement("p");
  title.className = "fixture-title";
  title.textContent = text;
  root.append(title);
}

function chart(
  root: HTMLElement,
  label: string,
  type: string,
  height: number,
  options: { grid?: boolean; labels?: string[]; series?: unknown[]; values?: (number | null)[] },
): ChartHost {
  const element = document.createElement("anga-chart") as ChartHost;
  element.className = "fixture-chart";
  element.setAttribute("label", label);
  element.setAttribute("type", type);
  element.setAttribute("data-visual-target", "chart");
  element.type = type;
  element.height = height;
  element.locale = "en-GB";
  element.showGrid = options.grid ?? false;
  element.labels = options.labels ?? [];
  element.series = options.series ?? [];
  element.values = options.values ?? [];
  root.append(element);
  return element;
}

function pie(
  root: HTMLElement,
  label: string,
  data: unknown[],
  attributes: Record<string, string> = {},
): PieHost {
  const element = document.createElement("anga-pie-chart") as PieHost;
  element.className = "fixture-chart";
  element.setAttribute("label", label);
  element.setAttribute("data-visual-target", "pie-chart");
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.height = 240;
  element.data = data;
  root.append(element);
  return element;
}

function scatter(root: HTMLElement): ScatterHost {
  const element = document.createElement("anga-scatter-chart") as ScatterHost;
  element.className = "fixture-chart";
  element.setAttribute("label", "Spend and revenue");
  element.setAttribute("x-label", "Spend");
  element.setAttribute("y-label", "Revenue");
  element.setAttribute("show-grid", "");
  element.setAttribute("data-visual-target", "scatter-chart");
  element.height = 300;
  element.points = scatterPoints;
  element.groups = scatterGroups;
  root.append(element);
  return element;
}

function depth(root: HTMLElement): DepthHost {
  const element = document.createElement("anga-depth-chart") as DepthHost;
  element.className = "fixture-chart";
  element.setAttribute("label", "BTC-USD order book");
  element.setAttribute("price-precision", "2");
  element.setAttribute("quantity-precision", "3");
  element.setAttribute("show-spread", "");
  element.setAttribute("data-visual-target", "depth-chart");
  element.height = 240;
  element.bids = depthBids();
  element.asks = depthAsks();
  root.append(element);
  return element;
}

const CHART_SIZE = { width: 760, height: 380 };

export const cases: Record<string, VisualCase> = {
  "chart-line": {
    ...CHART_SIZE,
    render(root) {
      heading(root, "Revenue and cost");
      chart(root, "Revenue and cost", "line", 240, {
        grid: true,
        labels: monthLabels,
        series: revenueSeries,
      });
    },
  },

  "chart-stacked-area": {
    ...CHART_SIZE,
    render(root) {
      heading(root, "Cloud usage");
      chart(root, "Cloud usage", "stacked-area", 240, {
        grid: true,
        labels: monthLabels,
        series: stackedAreaSeries,
      });
    },
  },

  "chart-right-axis": {
    ...CHART_SIZE,
    render(root) {
      heading(root, "Revenue and margin");
      const element = chart(root, "Revenue and margin", "bar", 240, {
        grid: true,
        labels: monthLabels,
        series: rightAxisSeries,
      });
      element.setAttribute("format", "number");
    },
  },

  "chart-area": {
    ...CHART_SIZE,
    render(root) {
      heading(root, "Storage and egress");
      chart(root, "Storage and egress", "area", 240, {
        grid: true,
        labels: monthLabels,
        series: areaSeries,
      });
    },
  },

  "chart-bar": {
    ...CHART_SIZE,
    render(root) {
      heading(root, "Tickets by state");
      chart(root, "Tickets by state", "bar", 240, {
        grid: true,
        labels: quarterlyLabels,
        series: groupedBarSeries,
      });
    },
  },

  "chart-stacked-bar": {
    ...CHART_SIZE,
    render(root) {
      heading(root, "Issues by priority");
      chart(root, "Issues by priority", "stacked-bar", 240, {
        grid: true,
        labels: quarterlyLabels,
        series: stackedBarSeries,
      });
    },
  },

  "chart-sparkline": {
    width: 400,
    height: 160,
    render(root) {
      heading(root, "Requests per minute");
      chart(root, "Requests per minute", "sparkline", 64, { values: sparklineValues });
    },
  },

  "chart-dark": {
    ...CHART_SIZE,
    theme: "dark",
    render(root) {
      heading(root, "Revenue and cost");
      chart(root, "Revenue and cost", "line", 240, {
        grid: true,
        labels: monthLabels,
        series: revenueSeries,
      });
    },
  },

  "chart-rtl": {
    ...CHART_SIZE,
    dir: "rtl",
    render(root) {
      heading(root, "Projected revenue");
      chart(root, "Projected revenue", "line", 240, {
        grid: true,
        labels: monthLabels,
        series: areaSeries,
      });
    },
  },

  "chart-narrow": {
    width: 360,
    height: 380,
    render(root) {
      heading(root, "Revenue and cost");
      chart(root, "Revenue and cost", "line", 240, {
        labels: monthLabels,
        series: revenueSeries,
      });
    },
  },

  pie: {
    width: 480,
    height: 420,
    render(root) {
      heading(root, "Traffic sources");
      pie(root, "Traffic sources", pieSlices, { "start-angle": "0" });
    },
  },

  donut: {
    width: 480,
    height: 420,
    render(root) {
      heading(root, "Portfolio allocation");
      pie(root, "Portfolio allocation", donutSlices, {
        "inner-radius": "0.6",
        "center-label": "Portfolio",
      });
    },
  },

  "scatter-groups": {
    width: 800,
    height: 440,
    render(root) {
      heading(root, "Spend and revenue");
      scatter(root);
    },
  },

  footprint: {
    width: 800,
    height: 420,
    render(root) {
      heading(root, "BTC-USD footprint");
      const element = document.createElement("anga-footprint-chart") as FootprintHost;
      element.className = "fixture-chart";
      element.setAttribute("label", "BTC-USD footprint");
      element.setAttribute("data-visual-target", "footprint-chart");
      element.height = 320;
      element.bars = footprintBars();
      root.append(element);
    },
  },

  funnel: {
    width: 760,
    height: 440,
    render(root) {
      heading(root, "Sign-up funnel");
      const element = document.createElement("anga-funnel-chart") as HTMLElement & {
        stages: unknown[];
        height: number;
      };
      element.className = "fixture-chart";
      element.setAttribute("label", "Sign-up funnel");
      element.setAttribute("data-visual-target", "funnel-chart");
      element.height = 320;
      element.stages = funnelStages;
      root.append(element);
    },
  },

  waterfall: {
    width: 760,
    height: 440,
    render(root) {
      heading(root, "Profit bridge");
      const element = document.createElement("anga-waterfall-chart") as HTMLElement & {
        items: unknown[];
        height: number;
      };
      element.className = "fixture-chart";
      element.setAttribute("label", "Profit bridge");
      element.setAttribute("data-visual-target", "waterfall-chart");
      element.height = 320;
      element.items = waterfallItems;
      root.append(element);
    },
  },

  treemap: {
    width: 800,
    height: 460,
    render(root) {
      heading(root, "Revenue by channel");
      const element = document.createElement("anga-treemap-chart") as HTMLElement & {
        data: unknown[];
        height: number;
      };
      element.className = "fixture-chart";
      element.setAttribute("label", "Revenue by channel");
      element.setAttribute("data-visual-target", "treemap-chart");
      element.height = 340;
      element.data = treemapData;
      root.append(element);
    },
  },

  gauge: {
    width: 440,
    height: 380,
    render(root) {
      heading(root, "Capacity used");
      const element = document.createElement("anga-gauge-chart") as HTMLElement & {
        value: number;
        min: number;
        max: number;
        target: number;
        zones: unknown[];
        valueLabel: string;
      };
      element.className = "fixture-chart";
      element.setAttribute("label", "Capacity used");
      element.setAttribute("format", "percent");
      element.setAttribute("data-visual-target", "gauge-chart");
      element.min = 0;
      element.max = 1;
      element.value = 0.72;
      element.target = 0.8;
      element.valueLabel = "Utilisation";
      element.zones = [
        { from: 0, to: 0.6, tone: "gain", label: "Healthy" },
        { from: 0.6, to: 0.85, tone: "pending", label: "Watch" },
        { from: 0.85, to: 1, tone: "danger", label: "Critical" },
      ];
      root.append(element);
    },
  },

  radar: {
    width: 560,
    height: 460,
    render(root) {
      heading(root, "Vehicle profile");
      const element = document.createElement("anga-radar-chart") as RadarHost;
      element.className = "fixture-chart";
      element.setAttribute("label", "Vehicle profile");
      element.setAttribute("data-visual-target", "radar-chart");
      element.height = 320;
      element.axes = radarAxes;
      element.series = radarSeries;
      root.append(element);
    },
  },

  heatmap: {
    width: 800,
    height: 400,
    render(root) {
      heading(root, "Regional change");
      const element = document.createElement("anga-heatmap-chart") as HeatmapHost;
      element.className = "fixture-chart";
      element.setAttribute("label", "Regional change");
      element.setAttribute("color-scale", "diverging");
      element.setAttribute("format", "percent");
      element.setAttribute("data-visual-target", "heatmap-chart");
      element.height = 280;
      element.rows = heatmapRows;
      element.columns = heatmapColumns;
      element.values = heatmapValues;
      root.append(element);
    },
  },

  depth: {
    width: 800,
    height: 380,
    render(root) {
      heading(root, "BTC-USD order book");
      depth(root);
    },
  },

  "depth-heatmap": {
    width: 800,
    height: 380,
    render(root) {
      heading(root, "BTC-USD book heatmap");
      const element = depth(root);
      element.heatmap = true;
      element.setBookHistory(depthHistory());
    },
  },

  /**
   * The financial chart draws on a canvas through the upstream library. The
   * fixture waits for `anga-ready` before the ready marker, then captures one
   * stable frame. Panes and drawings stay out of the baseline to keep it small.
   */
  financial: {
    width: 800,
    height: 380,
    render(root) {
      heading(root, "Financial chart");
      const element = document.createElement("anga-financial-chart") as FinancialHost;
      element.className = "fixture-chart";
      element.setAttribute("label", "BTC-USD");
      element.setAttribute("data-visual-target", "financial");
      element.setAttribute("range", "all");
      element.height = 300;
      element.bars = financialBars();
      element.volume = { visible: true, pane: false };
      root.append(element);
    },
  },
};
