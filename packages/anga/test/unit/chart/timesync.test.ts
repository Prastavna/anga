import { describe, expect, it } from "vite-plus/test";
import {
  ChartSyncGroup,
  getChartSyncGroup,
  releaseChartSyncGroup,
} from "../../../src/web/chart/core/timesync.ts";
import type { TimeRange, TimeScaleMember } from "../../../src/web/chart/core/timesync.ts";

function member(log: TimeRange[] = [], id = "member"): TimeScaleMember & { log: TimeRange[] } {
  return {
    id,
    log,
    getVisibleRange: () => log.at(-1) ?? null,
    setVisibleRange: (range) => {
      log.push(range);
    },
  };
}

function crosshairMember(
  log: Array<number | null> = [],
  id = "member",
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

describe("ChartSyncGroup", () => {
  it("adds and removes members and keeps size in step", () => {
    const group = new ChartSyncGroup("layout");
    const a = member([], "a");
    const b = member([], "b");
    const offA = group.add(a);
    group.add(b);
    expect(group.size).toBe(2);

    offA();
    offA();
    expect(group.size).toBe(1);

    group.remove(a);
    expect(group.size).toBe(1);
    group.remove(b);
    expect(group.size).toBe(0);
  });

  it("does not add the same member twice", () => {
    const group = new ChartSyncGroup("layout");
    const a = member();
    group.add(a);
    group.add(a);
    expect(group.size).toBe(1);
  });

  it("publishes to every member except the source", () => {
    const group = new ChartSyncGroup("layout");
    const source = member([], "source");
    const a = member([], "a");
    const b = member([], "b");
    group.add(source);
    group.add(a);
    group.add(b);

    group.publish(source, { from: 10, to: 20 });
    expect(source.log).toEqual([]);
    expect(a.log).toEqual([{ from: 10, to: 20 }]);
    expect(b.log).toEqual([{ from: 10, to: 20 }]);
  });

  it("ignores equal ranges within the epsilon and accepts a larger change", () => {
    const group = new ChartSyncGroup("layout");
    const source = member([], "source");
    const target = member([], "target");
    group.add(source);
    group.add(target);

    group.publish(source, { from: 10, to: 20 });
    group.publish(source, { from: 10 + 5e-10, to: 20 - 5e-10 });
    expect(target.log).toHaveLength(1);

    group.publish(source, { from: 10 + 1e-6, to: 20 });
    expect(target.log).toHaveLength(2);
  });

  it("ignores invalid ranges", () => {
    const group = new ChartSyncGroup("layout");
    const source = member([], "source");
    const target = member([], "target");
    group.add(source);
    group.add(target);

    group.publish(source, { from: Number.NaN, to: 20 });
    group.publish(source, { from: 10, to: Number.POSITIVE_INFINITY });
    group.publish(source, { from: 20, to: 20 });
    group.publish(source, { from: 20, to: 10 });
    expect(target.log).toEqual([]);
  });

  it("does not loop when a member publishes from its own setter", () => {
    const group = new ChartSyncGroup("layout");
    const outsider = member([], "outsider");
    const target = member([], "target");
    let calls = 0;
    const reentrant: TimeScaleMember = {
      getVisibleRange: () => null,
      setVisibleRange: (range) => {
        calls += 1;
        group.publish(reentrant, { from: range.from + 100, to: range.to + 100 });
      },
    };
    group.add(outsider);
    group.add(target);
    group.add(reentrant);

    group.publish(outsider, { from: 10, to: 20 });
    expect(calls).toBe(1);
    expect(target.log).toEqual([{ from: 10, to: 20 }]);
  });

  it("isolates a member that throws", () => {
    const group = new ChartSyncGroup("layout");
    const source = member([], "source");
    const target = member([], "target");
    const broken: TimeScaleMember = {
      getVisibleRange: () => null,
      setVisibleRange: () => {
        throw new Error("broken peer");
      },
    };
    group.add(source);
    group.add(broken);
    group.add(target);

    expect(() => group.publish(source, { from: 10, to: 20 })).not.toThrow();
    expect(target.log).toEqual([{ from: 10, to: 20 }]);
    expect(group.size).toBe(3);
  });
});

describe("ChartSyncGroup crosshair", () => {
  it("publishes a crosshair time to every member except the source", () => {
    const group = new ChartSyncGroup("layout");
    const source = crosshairMember([], "source");
    const a = crosshairMember([], "a");
    const b = crosshairMember([], "b");
    group.add(source);
    group.add(a);
    group.add(b);

    group.publishCrosshair(source, 1_767_000_060);
    expect(source.log).toEqual([]);
    expect(a.log).toEqual([1_767_000_060]);
    expect(b.log).toEqual([1_767_000_060]);
    expect(group.getCrosshairTime()).toBe(1_767_000_060);
  });

  it("clears every other member with null", () => {
    const group = new ChartSyncGroup("layout");
    const source = crosshairMember([], "source");
    const target = crosshairMember([], "target");
    group.add(source);
    group.add(target);

    group.publishCrosshair(source, 42);
    group.publishCrosshair(source, null);
    expect(target.log).toEqual([42, null]);
    expect(group.getCrosshairTime()).toBeNull();
  });

  it("ignores non-finite times", () => {
    const group = new ChartSyncGroup("layout");
    const source = crosshairMember([], "source");
    const target = crosshairMember([], "target");
    group.add(source);
    group.add(target);

    group.publishCrosshair(source, Number.NaN);
    group.publishCrosshair(source, Number.POSITIVE_INFINITY);
    group.publishCrosshair(source, Number.NEGATIVE_INFINITY);
    expect(target.log).toEqual([]);
    expect(group.getCrosshairTime()).toBeNull();
  });

  it("isolates a member that throws", () => {
    const group = new ChartSyncGroup("layout");
    const source = crosshairMember([], "source");
    const target = crosshairMember([], "target");
    const broken: TimeScaleMember = {
      getVisibleRange: () => null,
      setVisibleRange: () => {},
      setCrosshairTime: () => {
        throw new Error("broken peer");
      },
    };
    group.add(source);
    group.add(broken);
    group.add(target);

    expect(() => group.publishCrosshair(source, 7)).not.toThrow();
    expect(target.log).toEqual([7]);
    expect(group.size).toBe(3);
  });

  it("does not loop when a member republishes from its own setter", () => {
    const group = new ChartSyncGroup("layout");
    const outsider = crosshairMember([], "outsider");
    const target = crosshairMember([], "target");
    let calls = 0;
    const reentrant: TimeScaleMember = {
      getVisibleRange: () => null,
      setVisibleRange: () => {},
      setCrosshairTime: (time) => {
        calls += 1;
        group.publishCrosshair(reentrant, time);
      },
    };
    group.add(outsider);
    group.add(target);
    group.add(reentrant);

    group.publishCrosshair(outsider, 99);
    expect(calls).toBe(1);
    expect(target.log).toEqual([99]);
  });

  it("skips members without a crosshair setter", () => {
    const group = new ChartSyncGroup("layout");
    const source = crosshairMember([], "source");
    const rangeOnly = member([], "range-only");
    group.add(source);
    group.add(rangeOnly);

    expect(() => group.publishCrosshair(source, 5)).not.toThrow();
    expect(group.size).toBe(2);
  });

  it("stores a crosshair time through the test setter", () => {
    const group = new ChartSyncGroup("layout");
    group.setCrosshairTime(1_234);
    expect(group.getCrosshairTime()).toBe(1_234);
    group.setCrosshairTime(Number.NaN);
    expect(group.getCrosshairTime()).toBe(1_234);
    group.setCrosshairTime(null);
    expect(group.getCrosshairTime()).toBeNull();
  });

  it("drops the registry entry when the last crosshair member leaves", () => {
    const group = getChartSyncGroup("crosshair-cleanup");
    const a = crosshairMember([], "a");
    const b = crosshairMember([], "b");
    const offA = group.add(a);
    const offB = group.add(b);

    group.publishCrosshair(a, 10);
    expect(b.log).toEqual([10]);

    offA();
    offB();
    expect(group.size).toBe(0);
    expect(getChartSyncGroup("crosshair-cleanup")).not.toBe(group);
    releaseChartSyncGroup("crosshair-cleanup");
  });
});

describe("chart sync registry", () => {
  it("returns one group per normalised name", () => {
    const first = getChartSyncGroup("shared");
    const second = getChartSyncGroup("  shared  ");
    expect(second).toBe(first);

    const a = member();
    const off = first.add(a);
    expect(getChartSyncGroup("shared").size).toBe(1);
    off();
  });

  it("normalises a blank name to default", () => {
    const blank = getChartSyncGroup("   ");
    const named = getChartSyncGroup("default");
    expect(blank).toBe(named);
    expect(blank.name).toBe("default");

    const a = member();
    const off = named.add(a);
    off();
  });

  it("drops the group when the last member leaves", () => {
    const group = getChartSyncGroup("cleanup");
    const a = member();
    const off = group.add(a);
    expect(group.size).toBe(1);
    off();

    const fresh = getChartSyncGroup("cleanup");
    expect(fresh).not.toBe(group);
    expect(fresh.size).toBe(0);

    const b = member();
    const offFresh = fresh.add(b);
    offFresh();
    releaseChartSyncGroup("cleanup");
  });

  it("keeps a group that still has members when released", () => {
    const group = getChartSyncGroup("busy");
    const a = member();
    const off = group.add(a);
    releaseChartSyncGroup("busy");
    expect(getChartSyncGroup("busy")).toBe(group);
    off();
  });
});
