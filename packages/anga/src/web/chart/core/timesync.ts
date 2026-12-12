/**
 * Time-axis synchronisation for chart layouts.
 *
 * Several charts in one layout can share one visible window without a DOM
 * dependency. The group is a pure registry plus a fan-out call. Errors from one
 * member are isolated so a broken peer cannot stop the others.
 */

export interface TimeRange {
  /** UTC epoch seconds. */
  from: number;
  /** UTC epoch seconds. */
  to: number;
}

export interface TimeScaleMember {
  /** Stable optional identity for debugging and tests. */
  id?: string;
  getVisibleRange(): TimeRange | null;
  setVisibleRange(range: TimeRange): void;
  /** Optional crosshair channel. `null` clears the shared crosshair. */
  setCrosshairTime?(time: number | null): void;
}

/** Two ranges closer than this on both edges are treated as equal. */
const EPSILON = 1e-9;

function validRange(range: TimeRange): boolean {
  return Number.isFinite(range.from) && Number.isFinite(range.to) && range.from < range.to;
}

function sameRange(a: TimeRange, b: TimeRange): boolean {
  return Math.abs(a.from - b.from) <= EPSILON && Math.abs(a.to - b.to) <= EPSILON;
}

export class ChartSyncGroup {
  readonly name: string;
  private readonly members: TimeScaleMember[] = [];
  private readonly onEmpty: (() => void) | undefined;
  private lastRange: TimeRange | null = null;
  private lastCrosshair: number | null = null;
  private applying = false;
  private applyingCrosshair = false;

  constructor(name: string, onEmpty?: () => void) {
    this.name = name;
    this.onEmpty = onEmpty;
  }

  get size(): number {
    return this.members.length;
  }

  /**
   * Add a member. The returned unsubscribe is idempotent and safe to call after
   * the member was already removed.
   */
  add(member: TimeScaleMember): () => void {
    if (this.members.includes(member)) return () => {};
    this.members.push(member);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.remove(member);
    };
  }

  remove(member: TimeScaleMember): void {
    const index = this.members.indexOf(member);
    if (index < 0) return;
    this.members.splice(index, 1);
    if (this.members.length === 0) this.onEmpty?.();
  }

  /**
   * Broadcast a range to every member except the source.
   *
   * Invalid ranges are ignored. A range equal to the last published window is
   * ignored, which stops a pan echo. The `applying` guard stops a member that
   * publishes from its own setVisibleRange from starting a loop.
   */
  publish(source: TimeScaleMember, range: TimeRange): void {
    if (!validRange(range) || this.applying) return;
    if (this.lastRange && sameRange(this.lastRange, range)) return;

    this.lastRange = { from: range.from, to: range.to };
    this.applying = true;
    try {
      const members = this.members.slice();
      for (const member of members) {
        if (member === source) continue;
        try {
          member.setVisibleRange({ from: range.from, to: range.to });
        } catch {
          // One failed peer must not break the rest of the group.
        }
      }
    } finally {
      this.applying = false;
    }
  }

  /** The last crosshair time shared through this group, or null. */
  getCrosshairTime(): number | null {
    return this.lastCrosshair;
  }

  /** Record a crosshair time for tests without a fan-out call. */
  setCrosshairTime(time: number | null): void {
    if (time !== null && !Number.isFinite(time)) return;
    this.lastCrosshair = time;
  }

  /**
   * Share a crosshair time with every member except the source.
   *
   * `null` clears the crosshair on every other member. Non-finite times are
   * ignored. The guard uses the same pattern as `publish`, so a member that
   * sets its crosshair from its own setter cannot start a loop. One failed
   * member cannot stop the rest.
   */
  publishCrosshair(source: TimeScaleMember, time: number | null): void {
    if (time !== null && !Number.isFinite(time)) return;
    if (this.applyingCrosshair) return;

    this.lastCrosshair = time;
    this.applyingCrosshair = true;
    try {
      const members = this.members.slice();
      for (const member of members) {
        if (member === source) continue;
        if (!member.setCrosshairTime) continue;
        try {
          member.setCrosshairTime(time);
        } catch {
          // One failed peer must not break the rest of the group.
        }
      }
    } finally {
      this.applyingCrosshair = false;
    }
  }
}

const registry = new Map<string, ChartSyncGroup>();

function normaliseName(name: string): string {
  const trimmed = typeof name === "string" ? name.trim() : "";
  return trimmed.length > 0 ? trimmed : "default";
}

/** Return the group for a name, creating it on first use. */
export function getChartSyncGroup(name: string): ChartSyncGroup {
  const key = normaliseName(name);
  let group = registry.get(key);
  if (!group) {
    group = new ChartSyncGroup(key, () => {
      if (group && group.size === 0 && registry.get(key) === group) registry.delete(key);
    });
    registry.set(key, group);
  }
  return group;
}

/**
 * Drop an empty group from the registry.
 *
 * A group with members stays, because those members still hold it. This is a
 * defensive cleanup; the last member leaving removes the group automatically.
 */
export function releaseChartSyncGroup(name: string): void {
  const key = normaliseName(name);
  const group = registry.get(key);
  if (!group) return;
  if (group.size === 0) registry.delete(key);
}
