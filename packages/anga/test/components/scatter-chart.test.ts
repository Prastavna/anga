import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/scatter-chart/element.ts";
import { viewBoxToBox, type AngaScatterChart } from "../../src/web/scatter-chart/element.ts";
import { scatterChartGroups, scatterChartPoints } from "../fixtures/scatter-chart.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function scatter(markup = `<anga-scatter-chart label="Scatter"></anga-scatter-chart>`) {
  return mount(markup);
}

describe("anga-scatter-chart", () => {
  it("shows an empty state, a static image and a hidden table", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);
    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;

    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Scatter");
    expect(svg.getAttribute("viewBox")).toBe("0 0 640 260");
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(false);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(shadow.querySelector('[part="plot"]')?.hasAttribute("tabindex")).toBe(false);
    expect(shadow.querySelector('[part="legend"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("draws circles, axes, groups and a complete table", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = scatterChartPoints;
    el.groups = scatterChartGroups;
    el.xLabel = "Spend";
    el.yLabel = "Revenue";
    await settle(host);

    expect(shadow.querySelectorAll('[part="mark"]')).toHaveLength(5);
    expect(shadow.querySelector('[part="points"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="paths"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="bins"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="grid"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="x-axis-label"]')?.textContent?.trim()).toBe("Spend");
    expect(shadow.querySelector('[part="y-axis-label"]')?.textContent?.trim()).toBe("Revenue");
    expect(shadow.querySelectorAll('[part="legend-item"]')).toHaveLength(2);
    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(5);
    expect(shadow.querySelector("tbody tr")?.textContent).toContain("Aurora");
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("uses one path per group in the path tier", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = Array.from({ length: 200 }, (_, index) => ({
      id: `p-${index}`,
      x: index,
      y: (index * 37) % 100,
      group: "G",
    }));
    el.groups = [{ name: "G" }];
    el.maxPoints = 500;
    await settle(host);

    const marks = shadow.querySelectorAll('[part="mark"]');
    expect(marks).toHaveLength(1);
    expect(marks[0].getAttribute("d")?.startsWith("M")).toBe(true);
    expect(shadow.querySelector('[part="points"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="paths"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("aggregates a large point set into bins", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = scatterChartPoints;
    el.groups = scatterChartGroups;
    el.maxPoints = 2;
    await settle(host);

    const marks = Array.from(shadow.querySelectorAll('[part="mark"]'));
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.length).toBeLessThanOrEqual(scatterChartPoints.length);
    expect(shadow.querySelector('[part="bins"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="points"]')?.hasAttribute("hidden")).toBe(true);

    const total = marks.reduce(
      (sum, mark) => sum + Number(mark.getAttribute("data-count") ?? 0),
      0,
    );
    expect(total).toBe(scatterChartPoints.length);
  });

  it("uses application semantics, announces points and fires point-select", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = scatterChartPoints;
    el.groups = scatterChartGroups;
    el.xLabel = "Spend";
    el.yLabel = "Revenue";
    el.interactive = true;
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    expect(plot.getAttribute("tabindex")).toBe("0");
    expect(plot.getAttribute("role")).toBe("application");
    expect(svg.getAttribute("role")).toBeNull();
    expect(svg.getAttribute("aria-hidden")).toBe("true");

    const instructionsId = plot.getAttribute("aria-describedby") ?? "";
    expect(shadow.querySelector(`[id="${instructionsId}"]`)).toBeTruthy();
    expect(document.getElementById(instructionsId)).toBeNull();

    const selections: Array<{
      id: string;
      index: number;
      group: string;
      x: number;
      y: number;
      size: number;
    }> = [];
    el.addEventListener("point-select", (event) => {
      selections.push(
        (
          event as CustomEvent<{
            id: string;
            index: number;
            group: string;
            x: number;
            y: number;
            size: number;
          }>
        ).detail,
      );
    });

    plot.dispatchEvent(new Event("focus"));
    expect(shadow.querySelector('[part="focus-ring"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Aurora");
    expect(shadow.querySelector('[part="tooltip"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="tooltip"]')?.textContent).toContain("Aurora");

    keydown(plot, "ArrowRight");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Borealis");
    keydown(plot, "Enter");
    expect(selections.at(-1)).toEqual({
      id: "p2",
      index: 1,
      group: "Stable",
      x: 28,
      y: 52,
      size: 60,
    });

    keydown(plot, "ArrowDown");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Cascade");

    keydown(plot, "End");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Ember");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Point 5 of 5");
    keydown(plot, "ArrowRight");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Point 5 of 5");

    keydown(plot, "Home");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Aurora");
    keydown(plot, "ArrowLeft");
    expect(shadow.querySelector('[part="status"]')?.textContent).toContain("Point 1 of 5");

    keydown(plot, "End");
    keydown(plot, " ");
    expect(selections.at(-1)).toEqual({
      id: "p5",
      index: 4,
      group: "Watch",
      x: 83,
      y: 44,
      size: 10,
    });

    keydown(plot, "Escape");
    expect(shadow.querySelector('[part="focus-ring"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="tooltip"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="status"]')?.textContent?.trim()).toBe("");
  });

  it("toggles a group from the legend and fires group-toggle", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = scatterChartPoints;
    el.groups = scatterChartGroups;
    await settle(host);

    const events: Array<{ name: string; hidden: boolean }> = [];
    el.addEventListener("group-toggle", (event) => {
      events.push((event as CustomEvent<{ name: string; hidden: boolean }>).detail);
    });

    const watch = shadow.querySelector(
      '[part="legend-item"][data-group="Watch"]',
    ) as HTMLButtonElement;
    expect(watch.getAttribute("aria-pressed")).toBe("true");

    watch.click();
    await settle(host);
    expect(watch.getAttribute("aria-pressed")).toBe("false");
    expect(shadow.querySelectorAll('[part="mark"]')).toHaveLength(2);
    expect(events.at(-1)).toEqual({ name: "Watch", hidden: true });

    watch.click();
    await settle(host);
    expect(watch.getAttribute("aria-pressed")).toBe("true");
    expect(shadow.querySelectorAll('[part="mark"]')).toHaveLength(5);
    expect(events.at(-1)).toEqual({ name: "Watch", hidden: false });
  });

  it("switches at the circle, path and bin boundaries", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);
    const makePoints = (count: number) =>
      Array.from({ length: count }, (_, index) => ({
        id: `p-${index}`,
        x: index,
        y: index % 97,
        group: "G",
      }));

    el.groups = [{ name: "G" }];
    el.points = makePoints(160);
    await settle(host);
    expect(shadow.querySelectorAll('[part="mark"]')).toHaveLength(160);
    expect(shadow.querySelector('[part="points"]')?.hasAttribute("hidden")).toBe(false);

    el.points = makePoints(161);
    await settle(host);
    expect(shadow.querySelectorAll('[part="mark"]')).toHaveLength(1);
    expect(shadow.querySelector('[part="paths"]')?.hasAttribute("hidden")).toBe(false);

    el.maxPoints = 161;
    el.points = makePoints(162);
    await settle(host);
    expect(shadow.querySelector('[part="bins"]')?.hasAttribute("hidden")).toBe(false);
    const marks = Array.from(shadow.querySelectorAll('[part="mark"]'));
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.reduce((sum, mark) => sum + Number(mark.getAttribute("data-count") ?? 0), 0)).toBe(
      162,
    );
  });

  it("caps the hidden table at 1000 rows", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.maxPoints = 1;
    el.points = Array.from({ length: 1001 }, (_, index) => ({
      id: `p-${index}`,
      x: index,
      y: index % 11,
    }));
    await settle(host);

    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(1000);
    expect(shadow.querySelector('[part="table"] caption')?.textContent).toContain(
      "first 1000 of 1001",
    );
  });

  it("positions the tooltip in pixels under letterboxing without a re-render", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = [{ id: "center", label: "Center", x: 0, y: 0 }];
    el.xMin = -1;
    el.xMax = 1;
    el.yMin = -1;
    el.yMax = 1;
    el.interactive = true;
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const svg = shadow.querySelector('[part="svg"]') as SVGSVGElement;
    const tooltip = shadow.querySelector('[part="tooltip"]') as HTMLElement;
    const focus = shadow.querySelector('[part="focus-ring"]') as SVGCircleElement;
    const rect = {
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 320,
      bottom: 260,
      width: 320,
      height: 260,
      toJSON: () => ({}),
    };
    Object.defineProperty(svg, "getBoundingClientRect", { configurable: true, value: () => rect });
    Object.defineProperty(plot, "getBoundingClientRect", { configurable: true, value: () => rect });

    const originalRender = el.render.bind(el);
    let renders = 0;
    (el as unknown as { render: () => unknown }).render = () => {
      renders += 1;
      return originalRender();
    };

    const target = viewBoxToBox(
      { x: 338, y: 117 },
      { width: 640, height: 260 },
      { width: 320, height: 260 },
    );
    plot.dispatchEvent(
      new MouseEvent("pointermove", {
        clientX: target.x,
        clientY: target.y,
        bubbles: true,
        composed: true,
      }),
    );

    expect(renders).toBe(0);
    expect(focus.getAttribute("cx")).toBe("338");
    expect(focus.getAttribute("cy")).toBe("117");
    expect(tooltip.hasAttribute("hidden")).toBe(false);
    expect(tooltip.textContent).toContain("Center");
    expect(tooltip.style.left).toBe("79px");
    expect(tooltip.style.top).toBe("49.5px");
  });

  it("ignores pointer moves when the SVG has no layout box", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = scatterChartPoints;
    el.interactive = true;
    await settle(host);

    const plot = shadow.querySelector('[part="plot"]') as HTMLElement;
    const svg = shadow.querySelector('[part="svg"]') as SVGSVGElement;
    const zero = {
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      toJSON: () => ({}),
    };
    Object.defineProperty(svg, "getBoundingClientRect", { configurable: true, value: () => zero });

    const originalRender = el.render.bind(el);
    let renders = 0;
    (el as unknown as { render: () => unknown }).render = () => {
      renders += 1;
      return originalRender();
    };

    expect(() =>
      plot.dispatchEvent(
        new MouseEvent("pointermove", {
          clientX: 10,
          clientY: 10,
          bubbles: true,
          composed: true,
        }),
      ),
    ).not.toThrow();
    expect(renders).toBe(0);
    expect(shadow.querySelector('[part="focus-ring"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("shows loading and error states in place of the chart body", async () => {
    const host = await scatter();
    const el = host.querySelector("anga-scatter-chart") as AngaScatterChart;
    const shadow = shadowOf(el);

    el.points = scatterChartPoints;
    el.loading = true;
    await settle(host);
    expect(shadow.querySelector('[part="loading"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="grid"]')?.parentElement?.hasAttribute("hidden")).toBe(true);

    el.loading = false;
    el.error = "Failed to load";
    await settle(host);
    expect(shadow.querySelector('[part="error"]')?.textContent).toContain("Failed to load");
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });
});
