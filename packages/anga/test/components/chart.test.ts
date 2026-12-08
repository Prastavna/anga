import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/chart/element.ts";
import type { AngaChart } from "../../src/web/chart/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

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
  });

  it("draws a polyline for a line chart", async () => {
    const host = await mount(`<anga-chart></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [1, 4, 2];
    el.labels = ["Mon", "Tue", "Wed"];
    el.showGrid = true;
    await settle(host);

    const line = shadow.querySelector('[part="line"]') as SVGElement;
    expect(line).toBeTruthy();
    expect(line.hasAttribute("hidden")).toBe(false);
    expect(line.getAttribute("points")?.split(" ")).toHaveLength(3);
    expect(shadow.querySelectorAll('[part="bars"] rect')).toHaveLength(0);
    expect(shadow.querySelector('[part="grid"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="axis"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="axis"]')?.textContent).toContain("Mon");
    expect(shadow.querySelector('[part="axis"]')?.textContent).toContain("Wed");
    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(3);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("draws one rect for each bar", async () => {
    const host = await mount(`<anga-chart type="bar"></anga-chart>`);
    const el = host.querySelector("anga-chart") as AngaChart;
    const shadow = shadowOf(el);

    el.values = [3, 5, 8, 2];
    el.labels = ["Q1", "Q2", "Q3", "Q4"];
    await settle(host);

    expect(shadow.querySelectorAll('[part="bars"] rect')).toHaveLength(4);
    expect(shadow.querySelector('[part="line"]')?.hasAttribute("hidden")).toBe(true);
    expect(el.getAttribute("type")).toBe("bar");
  });
});
