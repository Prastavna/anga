import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/statistic/element.ts";
import type { AngaStatistic } from "../../src/web/statistic/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-statistic", () => {
  it("renders the label, value, prefix and suffix", async () => {
    const host = await mount(`
      <anga-statistic
        label="Revenue"
        value="1,240"
        prefix="$"
        suffix="k"
      ></anga-statistic>
    `);
    const el = host.querySelector("anga-statistic") as AngaStatistic;
    const shadow = shadowOf(el);

    expect(shadow.querySelector('[part="label"]')?.textContent?.trim()).toBe("Revenue");
    expect(shadow.querySelector('[part="value"]')?.textContent).toContain("1,240");
    expect(shadow.querySelector('[part="prefix"]')?.textContent).toBe("$");
    expect(shadow.querySelector('[part="suffix"]')?.textContent).toBe("k");
    expect(el.value).toBe("1,240");
  });

  it("shows the trend arrow and trend value", async () => {
    const host = await mount(`
      <anga-statistic
        label="Revenue"
        value="1,240"
        trend="up"
        trend-value="12%"
        description="vs last month"
      ></anga-statistic>
    `);
    const el = host.querySelector("anga-statistic") as AngaStatistic;
    const shadow = shadowOf(el);
    const trend = shadow.querySelector('[part="trend"]');

    expect(trend?.hasAttribute("hidden")).toBe(false);
    expect(trend?.textContent).toContain("↑");
    expect(trend?.textContent).toContain("12%");
    expect(trend?.textContent).toContain("Up");
    expect(el.trendValue).toBe("12%");
    expect(shadow.querySelector('[part="description"]')?.textContent?.trim()).toBe("vs last month");
  });

  it("reflects the tone and hides an empty trend", async () => {
    const host = await mount(`
      <anga-statistic label="Loss" value="80" tone="loss"></anga-statistic>
    `);
    const el = host.querySelector("anga-statistic") as AngaStatistic;
    const shadow = shadowOf(el);

    expect(el.tone).toBe("loss");
    expect(el.getAttribute("tone")).toBe("loss");
    expect(shadow.querySelector('[part="trend"]')?.hasAttribute("hidden")).toBe(true);
  });
});
