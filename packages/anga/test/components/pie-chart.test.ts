import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/pie-chart/element.ts";
import type { AngaPieChart } from "../../src/web/pie-chart/element.ts";
import { pieChartData } from "../fixtures/pie-chart.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function pie(
  markup = `<anga-pie-chart label="Traffic"></anga-pie-chart>`,
): Promise<HTMLDivElement> {
  return mount(markup);
}

describe("anga-pie-chart", () => {
  it("shows an empty state, an accessible image and a hidden table", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);
    const svg = shadow.querySelector('[part="svg"]') as SVGElement;
    const empty = shadow.querySelector('[part="empty"]') as HTMLElement;
    const table = shadow.querySelector('[part="table"]') as HTMLTableElement;

    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Traffic");
    expect(svg.getAttribute("viewBox")).toBe("0 0 320 240");
    expect(empty.hasAttribute("hidden")).toBe(false);
    expect(empty.textContent).toContain("No data");
    expect(table.classList.contains("visually-hidden")).toBe(true);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(shadow.querySelector('[part="slices"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="center"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("draws a donut with a centre total, outside labels and a legend", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);

    el.data = pieChartData;
    el.innerRadius = 0.6;
    el.centerLabel = "Sessions";
    await settle(host);

    expect(shadow.querySelectorAll('[part="slice"]')).toHaveLength(4);
    expect(shadow.querySelectorAll('[part="slice"]:not([hidden])')).toHaveLength(3);
    expect(shadow.querySelector('[part="center"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="center-value"]')?.textContent?.trim()).toBe("88");
    expect(shadow.querySelector('[part="center-label"]')?.textContent?.trim()).toBe("Sessions");
    expect(shadow.querySelectorAll('[part="label"]:not([hidden])').length).toBeGreaterThan(0);
    expect(shadow.querySelectorAll('[part="legend-item"]')).toHaveLength(4);
    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(shadow.querySelector("thead")?.textContent).toContain("Share");
    expect(shadow.querySelector('[part="legend-item"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("toggles a slice from the legend and keeps its table row", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);

    el.data = pieChartData;
    el.innerRadius = 0.6;
    el.locale = "en-US";
    await settle(host);

    const events: Array<{ id: string; label: string; hidden: boolean }> = [];
    el.addEventListener("slice-toggle", (event) => {
      events.push((event as CustomEvent<{ id: string; label: string; hidden: boolean }>).detail);
    });

    const direct = shadow.querySelector(
      '[part="legend-item"][data-slice-id="direct"]',
    ) as HTMLButtonElement;
    direct.click();
    await settle(host);

    expect(direct.getAttribute("aria-pressed")).toBe("false");
    expect(
      shadow.querySelector('[part="slice"][data-slice-id="direct"]')?.hasAttribute("hidden"),
    ).toBe(true);
    expect(shadow.querySelector('[part="center-value"]')?.textContent?.trim()).toBe("46");
    expect(shadow.querySelectorAll("tbody tr")).toHaveLength(4);
    const row = Array.from(shadow.querySelectorAll("tbody tr")).find((item) =>
      item.textContent?.includes("Direct"),
    );
    expect(row?.textContent).toContain("47.7%");
    expect(events.at(-1)).toEqual({ id: "direct", label: "Direct", hidden: true });

    direct.click();
    await settle(host);
    expect(direct.getAttribute("aria-pressed")).toBe("true");
    expect(shadow.querySelector('[part="center-value"]')?.textContent?.trim()).toBe("88");
    expect(events.at(-1)).toEqual({ id: "direct", label: "Direct", hidden: false });
  });

  it("merges the slice tail into Other", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);

    el.data = [
      { label: "One", value: 50 },
      { label: "Two", value: 30 },
      { label: "Three", value: 10 },
      { label: "Four", value: 5 },
      { label: "Five", value: 5 },
    ];
    el.maxSlices = 3;
    el.otherLabel = "Rest";
    await settle(host);

    const legend = Array.from(shadow.querySelectorAll('[part="legend-item"]'));
    expect(legend).toHaveLength(3);
    expect(legend[2].textContent).toContain("Rest");
    expect(shadow.querySelector('[part="table"]')?.textContent).toContain("Rest");
    expect(shadow.querySelectorAll('[part="slice"]:not([hidden])')).toHaveLength(3);
  });

  it("draws a full circle and an annulus for a single slice", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);

    el.data = [{ label: "All", value: 10 }];
    await settle(host);
    const piePath = shadow.querySelector('[part="slice"]')?.getAttribute("d") ?? "";
    expect(piePath.match(/a/g)).toHaveLength(2);

    el.innerRadius = 0.5;
    await settle(host);
    const donutPath = shadow.querySelector('[part="slice"]')?.getAttribute("d") ?? "";
    expect(donutPath.match(/a/g)).toHaveLength(4);
    expect(donutPath.endsWith("Z")).toBe(true);
  });

  it("keeps negative and zero values out of the ring with a clear legend state", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);

    el.data = [...pieChartData, { id: "zero", label: "Zero", value: 0 }];
    el.locale = "en-US";
    await settle(host);

    const events: Array<{ id: string; label: string; hidden: boolean }> = [];
    el.addEventListener("slice-toggle", (event) => {
      events.push((event as CustomEvent<{ id: string; label: string; hidden: boolean }>).detail);
    });

    for (const id of ["refund", "zero"]) {
      const item = shadow.querySelector(
        `[part="legend-item"][data-slice-id="${id}"]`,
      ) as HTMLButtonElement;
      expect(item.textContent?.trim().length).toBeGreaterThan(0);
      expect(item.getAttribute("aria-pressed")).toBe("false");
      expect(item.disabled).toBe(true);
      expect(
        shadow.querySelector(`[part="slice"][data-slice-id="${id}"]`)?.hasAttribute("hidden"),
      ).toBe(true);
    }

    const table = shadow.querySelector('[part="table"]')?.textContent ?? "";
    expect(table).toContain("Refund");
    expect(table).toContain("Zero");
    expect(table).toContain("0%");

    (
      shadow.querySelector('[part="legend-item"][data-slice-id="refund"]') as HTMLButtonElement
    ).click();
    expect(events).toHaveLength(0);
  });

  it("shows loading and error states in place of the chart body", async () => {
    const host = await pie();
    const el = host.querySelector("anga-pie-chart") as AngaPieChart;
    const shadow = shadowOf(el);

    el.loading = true;
    await settle(host);
    expect(shadow.querySelector('[part="loading"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="slices"]')?.hasAttribute("hidden")).toBe(true);

    el.loading = false;
    el.error = "Failed to load";
    await settle(host);
    expect(shadow.querySelector('[part="error"]')?.textContent).toContain("Failed to load");
    expect(shadow.querySelector('[part="loading"]')?.hasAttribute("hidden")).toBe(true);
  });
});
