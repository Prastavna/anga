import { afterEach, describe, expect, it } from "vite-plus/test";
import { AngaFinancialChart } from "../../../src/web/financial-chart/element.ts";
import { getChartSyncGroup, releaseChartSyncGroup } from "../../../src/web/chart/core/timesync.ts";
import type { TimeRange, TimeScaleMember } from "../../../src/web/chart/core/timesync.ts";
import { createFakeBridge, financialBars } from "../../fixtures/financial-chart.ts";
import type { FakeBridge } from "../../fixtures/financial-chart.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

function createElement(bridge: FakeBridge): AngaFinancialChart {
  const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
  element.bars = financialBars(12);
  element.engineFactory = async () => bridge;
  return element;
}

async function mount(element: AngaFinancialChart): Promise<void> {
  document.body.append(element);
  await element.updateComplete;
  await element.engineReady;
  await element.updateComplete;
}

function peer(log: TimeRange[], id: string): TimeScaleMember & { log: TimeRange[] } {
  return {
    id,
    log,
    getVisibleRange: () => log.at(-1) ?? null,
    setVisibleRange: (range) => {
      log.push(range);
    },
  };
}

function crosshairPeer(
  log: Array<number | null> = [],
  id = "crosshair-peer",
): TimeScaleMember & { log: Array<number | null> } {
  return {
    id,
    log,
    getVisibleRange: () => null,
    setVisibleRange: () => {},
    setCrosshairTime: (time) => {
      log.push(time);
    },
  };
}

function recordCrosshair(bridge: FakeBridge): {
  set: Array<{ price: number; time: number; series: unknown }>;
  clear: number;
} {
  const record = {
    set: [] as Array<{ price: number; time: number; series: unknown }>,
    clear: 0,
  };
  bridge.chart.setCrosshairPosition = (price, time, series) => {
    record.set.push({ price, time: time as number, series });
    for (const handler of bridge.chart.crosshairHandlers) {
      handler({ time, seriesData: new Map([[series, { close: price }]]) });
    }
  };
  bridge.chart.clearCrosshairPosition = () => {
    record.clear += 1;
  };
  return record;
}

describe("financial chart sync membership", () => {
  it("joins a named group on connect and leaves on disconnect", async () => {
    releaseChartSyncGroup("membership");
    const group = getChartSyncGroup("membership");
    const element = createElement(createFakeBridge());
    element.syncGroup = "membership";

    await mount(element);
    expect(group.size).toBe(1);

    element.remove();
    expect(group.size).toBe(0);

    const fresh = getChartSyncGroup("membership");
    expect(fresh).not.toBe(group);
    releaseChartSyncGroup("membership");
  });

  it("does not join a group for a blank name", async () => {
    releaseChartSyncGroup("default");
    const element = createElement(createFakeBridge());
    element.syncGroup = "   ";
    await mount(element);
    expect(getChartSyncGroup("default").size).toBe(0);
    element.remove();
    releaseChartSyncGroup("default");
  });

  it("moves membership when syncGroup changes and clears it", async () => {
    releaseChartSyncGroup("from-group");
    releaseChartSyncGroup("to-group");
    const from = getChartSyncGroup("from-group");
    const to = getChartSyncGroup("to-group");
    const element = createElement(createFakeBridge());
    element.syncGroup = "from-group";

    await mount(element);
    expect(from.size).toBe(1);
    expect(to.size).toBe(0);

    element.syncGroup = "to-group";
    await element.updateComplete;
    expect(from.size).toBe(0);
    expect(to.size).toBe(1);

    element.syncGroup = "";
    await element.updateComplete;
    expect(to.size).toBe(0);
    expect(from.size).toBe(0);

    element.remove();
    releaseChartSyncGroup("from-group");
    releaseChartSyncGroup("to-group");
  });
});

describe("financial chart sync ranges", () => {
  it("applies a peer range through the library and does not echo it", async () => {
    releaseChartSyncGroup("apply");
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    element.syncGroup = "apply";
    await mount(element);

    const group = getChartSyncGroup("apply");
    const source = peer([], "source");
    const target = peer([], "target");
    group.add(source);
    group.add(target);

    // The library would normally report the applied window synchronously.
    const scale = bridge.chart.scale;
    const originalTimeScale = bridge.chart.timeScale.bind(bridge.chart);
    bridge.chart.timeScale = () => {
      const api = originalTimeScale();
      return {
        ...api,
        setVisibleRange(range) {
          api.setVisibleRange(range);
          for (const handler of scale.handlers) handler({ from: range.from, to: range.to });
        },
      };
    };

    const bars = financialBars(12);
    const wide = { from: bars[0].time - 3600, to: bars[bars.length - 1].time + 3600 };
    group.publish(source, wide);

    const applied = scale.visibleRanges.at(-1)!;
    expect(applied).toEqual({ from: bars[0].time, to: bars[bars.length - 1].time });
    expect(source.log).toEqual([]);
    expect(target.log).toEqual([wide]);

    element.remove();
  });

  it("clamps a public range to the first and last bar", async () => {
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    await mount(element);
    const bars = financialBars(12);

    element.setVisibleRange({ from: bars[0].time - 5000, to: bars[4].time });
    expect(bridge.chart.scale.visibleRanges.at(-1)).toEqual({
      from: bars[0].time,
      to: bars[4].time,
    });

    element.setVisibleRange({ from: bars[6].time, to: bars[bars.length - 1].time + 5000 });
    expect(bridge.chart.scale.visibleRanges.at(-1)).toEqual({
      from: bars[6].time,
      to: bars[bars.length - 1].time,
    });

    element.remove();
  });

  it("publishes the hovered crosshair time and clears it on leave", async () => {
    releaseChartSyncGroup("crosshair-publish");
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    element.syncGroup = "crosshair-publish";
    await mount(element);
    const bars = financialBars(12);

    const group = getChartSyncGroup("crosshair-publish");
    const target = crosshairPeer([], "target");
    group.add(target);

    const handler = bridge.chart.crosshairHandlers[0];
    handler({ time: bars[3].time, seriesData: new Map() });
    expect(target.log).toEqual([bars[3].time]);

    handler({ time: undefined, seriesData: new Map() });
    expect(target.log).toEqual([bars[3].time, null]);

    element.remove();
    releaseChartSyncGroup("crosshair-publish");
  });

  it("applies a peer crosshair through the library and does not echo it", async () => {
    releaseChartSyncGroup("crosshair-apply");
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    element.syncGroup = "crosshair-apply";
    await mount(element);
    const bars = financialBars(12);
    const record = recordCrosshair(bridge);

    const group = getChartSyncGroup("crosshair-apply");
    const source = crosshairPeer([], "source");
    const observer = crosshairPeer([], "observer");
    group.add(source);
    group.add(observer);

    group.publishCrosshair(source, bars[5].time);
    expect(record.set).toHaveLength(1);
    expect(record.set[0].time).toBe(bars[5].time);
    expect(record.set[0].price).toBe(bars[5].close);
    expect(record.set[0].series).toBe(bridge.chart.series[0]);

    // The fake setter fires the crosshair handler synchronously, like the
    // library. The element must swallow that echo. The observer gets the
    // original publication once; a second entry would be an echo.
    expect(source.log).toEqual([]);
    expect(observer.log).toEqual([bars[5].time]);

    element.remove();
    releaseChartSyncGroup("crosshair-apply");
  });

  it("clears the local crosshair when a peer time is outside the bars", async () => {
    releaseChartSyncGroup("crosshair-clamp");
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    element.syncGroup = "crosshair-clamp";
    await mount(element);
    const bars = financialBars(12);
    const record = recordCrosshair(bridge);

    const group = getChartSyncGroup("crosshair-clamp");
    const source = crosshairPeer([], "source");
    group.add(source);

    group.publishCrosshair(source, bars[bars.length - 1].time + 3_600);
    expect(record.set).toEqual([]);
    expect(record.clear).toBe(1);

    group.publishCrosshair(source, bars[0].time - 3_600);
    expect(record.set).toEqual([]);
    expect(record.clear).toBe(2);

    element.remove();
    releaseChartSyncGroup("crosshair-clamp");
  });

  it("respects syncCrosshair false in both directions", async () => {
    releaseChartSyncGroup("crosshair-off");
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    element.syncGroup = "crosshair-off";
    element.syncCrosshair = false;
    await mount(element);
    const bars = financialBars(12);
    const record = recordCrosshair(bridge);

    const group = getChartSyncGroup("crosshair-off");
    const target = crosshairPeer([], "target");
    const source = crosshairPeer([], "source");
    group.add(target);
    group.add(source);

    bridge.chart.crosshairHandlers[0]({ time: bars[2].time, seriesData: new Map() });
    expect(target.log).toEqual([]);

    group.publishCrosshair(source, bars[4].time);
    expect(record.set).toEqual([]);
    expect(record.clear).toBe(0);

    element.remove();
    releaseChartSyncGroup("crosshair-off");
  });

  it("returns the visible range and guards invalid input", async () => {
    const bridge = createFakeBridge();
    const element = createElement(bridge);
    const bars = financialBars(12);

    expect(element.getVisibleRange()).toBeNull();
    element.setVisibleRange({ from: bars[1].time, to: bars[2].time });

    await mount(element);
    expect(element.getVisibleRange()).toEqual({
      from: bars[0].time,
      to: bars[bars.length - 1].time,
    });

    element.setVisibleRange({ from: bars[2].time, to: bars[6].time });
    expect(element.getVisibleRange()).toEqual({ from: bars[2].time, to: bars[6].time });

    const before = bridge.chart.scale.visibleRanges.length;
    element.setVisibleRange({ from: Number.NaN, to: bars[6].time });
    element.setVisibleRange({ from: bars[6].time, to: bars[2].time });
    element.setVisibleRange({ from: bars[0].time - 10_000, to: bars[0].time - 5_000 });
    expect(bridge.chart.scale.visibleRanges).toHaveLength(before);

    element.remove();
  });
});
