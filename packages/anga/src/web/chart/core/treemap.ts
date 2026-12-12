/**
 * Treemap maths.
 *
 * Pure functions only. The element passes explicit dimensions, so the same code
 * runs in a unit test, on the server and in the browser.
 *
 * Values:
 * - A leaf uses its positive finite value. Zero, negative and non-finite leaf
 *   values are dropped.
 * - A parent uses its own positive finite value when set; otherwise it sums the
 *   values of its children.
 * - A missing id becomes a stable path id built from the labels.
 */

import { clamp } from "./scale.ts";
import type { ChartTone } from "./types.ts";

/** Smallest visible hierarchy depth. */
export const TREEMAP_MIN_DEPTH = 1;
/** Largest visible hierarchy depth. */
export const TREEMAP_MAX_DEPTH = 4;
/** Default visible hierarchy depth. */
export const TREEMAP_DEFAULT_DEPTH = 2;
/** Default inner padding in pixels per level. */
export const TREEMAP_DEFAULT_PADDING = 2;
/** Height of the parent header band, in pixels. */
export const TREEMAP_HEADER_HEIGHT = 16;
/** Largest number of table rows. */
export const TREEMAP_TABLE_LIMIT = 200;
/** A pathological chain is cut here so recursion cannot overflow. */
const NORMALIZE_LIMIT = 64;

/** Series tones, in cycle order. */
export const TREEMAP_TONES: readonly ChartTone[] = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

const TONE_SET = new Set<string>([
  ...TREEMAP_TONES,
  "accent",
  "gain",
  "danger",
  "muted",
  "pending",
  "carbon",
]);

/** Public input node. */
export interface TreemapNode {
  id?: string;
  label: string;
  value?: number;
  children?: TreemapNode[];
  tone?: ChartTone;
  color?: string;
}

/** A validated node with a stable id, a value and an inherited colour. */
export interface NormalizedTreemapNode {
  id: string;
  label: string;
  value: number;
  depth: number;
  tone: ChartTone;
  color: string;
  parentId: string | null;
  /** Labels from the root to this node. */
  path: string[];
  children: NormalizedTreemapNode[];
}

export interface TreemapNormalizeOptions {
  /** Deepest level kept. Defaults to a safe recursion bound. */
  maxDepth?: number;
}

export interface TreemapRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One laid-out node. Parents appear before their children. */
export interface TreemapLayoutNode extends TreemapRect {
  id: string;
  label: string;
  value: number;
  depth: number;
  tone: ChartTone;
  color: string;
  hasChildren: boolean;
  parentId: string | null;
  path: string[];
}

export interface TreemapLayoutOptions {
  /** Visible hierarchy depth, 1 to 4. */
  depth?: number;
  /** Inner padding in pixels per level. */
  padding?: number;
}

export interface TreemapSquarifyItem {
  value: number;
}

export interface TreemapTableRow {
  id: string;
  label: string;
  value: number;
  share: number;
}

export interface TreemapTableModel {
  caption: string;
  columns: string[];
  rows: TreemapTableRow[];
}

export interface TreemapTableOptions {
  caption?: string;
  depth?: number;
  /** Body row cap. Never above 200. */
  maxRows?: number;
}

export interface TreemapLargestLeaf {
  id: string;
  label: string;
  value: number;
  share: number;
  path: string[];
}

export interface TreemapSummary {
  total: number;
  leaves: number;
  largest: TreemapLargestLeaf | null;
}

export interface TreemapSummaryOptions {
  depth?: number;
}

function finite(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function positive(value: unknown): number | null {
  const number = Number(value);
  return value === null || value === undefined || !Number.isFinite(number) || number <= 0
    ? null
    : number;
}

function integer(value: unknown, fallback: number, min: number, max: number): number {
  return clamp(Math.round(finite(value, fallback)), min, max);
}

function labelOf(value: unknown, index: number): string {
  const raw = typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
  const text = raw.trim();
  return text.length > 0 ? text : `Node ${index + 1}`;
}

function slug(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "node"
  );
}

function uniqueId(raw: unknown, path: readonly string[], used: Set<string>): string {
  const explicit = typeof raw === "string" ? raw.trim() : "";
  const base = explicit.length > 0 ? explicit : path.map(slug).join("/") || "node";
  let id = base;
  let suffix = 2;
  while (used.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  used.add(id);
  return id;
}

function toneOf(value: unknown): ChartTone | null {
  return typeof value === "string" && TONE_SET.has(value) ? (value as ChartTone) : null;
}

function colorOf(value: unknown): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : "";
}

/**
 * Validate a tree and compute values, ids, depth and colour.
 *
 * Sibling order is preserved. A node below the value threshold is removed from
 * its parent, so the result never contains a zero-sized branch.
 */
export function normalizeTreemap(
  data: readonly TreemapNode[] | undefined,
  options: TreemapNormalizeOptions = {},
): NormalizedTreemapNode[] {
  const limit = integer(options.maxDepth, NORMALIZE_LIMIT, 1, NORMALIZE_LIMIT);
  const used = new Set<string>();

  const siblings = (
    source: readonly TreemapNode[] | undefined,
    depth: number,
    parentId: string | null,
    parentPath: readonly string[],
    inheritedTone: ChartTone | null,
    inheritedColor: string,
  ): NormalizedTreemapNode[] => {
    if (!Array.isArray(source) || depth > limit) return [];
    const nodes: NormalizedTreemapNode[] = [];

    source.forEach((raw, index) => {
      if (!raw || typeof raw !== "object") return;
      const label = labelOf(raw.label, index);
      const path = [...parentPath, label];
      const id = uniqueId(raw.id, path, used);
      const tone = toneOf(raw.tone) ?? inheritedTone ?? TREEMAP_TONES[index % TREEMAP_TONES.length];
      const color = colorOf(raw.color) || inheritedColor;
      const children = siblings(raw.children, depth + 1, id, path, tone, color);
      const own = positive(raw.value);
      const sum = children.reduce((total, child) => total + child.value, 0);
      const value = own ?? (Number.isFinite(sum) ? sum : 0);
      if (!(value > 0)) return;

      nodes.push({
        id,
        label,
        value,
        depth,
        tone: tone ?? "series-1",
        color,
        parentId,
        path,
        children,
      });
    });

    return nodes;
  };

  return siblings(data, 1, null, [], null, "");
}

function worstRatio(row: readonly number[], areas: readonly number[], side: number): number {
  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = 0;
  for (const index of row) {
    const area = areas[index];
    sum += area;
    if (area < min) min = area;
    if (area > max) max = area;
  }
  if (!(sum > 0) || !(side > 0) || !(min > 0)) return Number.POSITIVE_INFINITY;
  const square = side * side;
  return Math.max((square * max) / (sum * sum), (sum * sum) / (square * min));
}

/**
 * Squarified treemap rectangles.
 *
 * The input order is kept. The rectangles tile the box exactly: no gaps between
 * siblings and no rectangle outside the bounds. Empty input returns an empty
 * array. A zero-sized box or an all-zero input returns zero-sized rectangles at
 * the origin. No coordinate is NaN.
 */
export function squarify(
  items: readonly TreemapSquarifyItem[] | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
): TreemapRect[] {
  const source = Array.isArray(items) ? items : [];
  if (source.length === 0) return [];

  const originX = finite(x);
  const originY = finite(y);
  const boxWidth = Math.max(0, finite(width));
  const boxHeight = Math.max(0, finite(height));
  const values = source.map((item) => Math.max(0, finite(item?.value)));
  const rects: TreemapRect[] = values.map(() => ({
    x: originX,
    y: originY,
    width: 0,
    height: 0,
  }));

  let largest = 0;
  for (const value of values) {
    if (value > largest) largest = value;
  }
  if (!(boxWidth > 0) || !(boxHeight > 0) || !(largest > 0)) return rects;

  // Divide by the largest value first. This keeps the weight sum finite even
  // when two values are close to Number.MAX_VALUE.
  const weights = values.map((value) => value / largest);
  let weightTotal = 0;
  for (const weight of weights) weightTotal += weight;
  if (!(weightTotal > 0) || !Number.isFinite(weightTotal)) return rects;

  const areaTotal = boxWidth * boxHeight;
  const areas = weights.map((weight) => (weight / weightTotal) * areaTotal);
  const order: number[] = [];
  for (let index = 0; index < areas.length; index += 1) {
    if (areas[index] > 0) order.push(index);
  }
  if (order.length === 0) return rects;

  let rx = originX;
  let ry = originY;
  let rw = boxWidth;
  let rh = boxHeight;
  let cursor = 0;

  while (cursor < order.length && rw > 0 && rh > 0) {
    const side = Math.min(rw, rh);
    let row: number[] = [order[cursor]];
    cursor += 1;
    while (cursor < order.length) {
      const candidate = [...row, order[cursor]];
      if (worstRatio(candidate, areas, side) > worstRatio(row, areas, side)) break;
      row = candidate;
      cursor += 1;
    }

    let rowArea = 0;
    for (const index of row) rowArea += areas[index];
    if (!(rowArea > 0)) break;

    if (rw >= rh) {
      const columnWidth = Math.min(rw, rowArea / rh);
      let oy = ry;
      row.forEach((index, position) => {
        const last = position === row.length - 1;
        const itemHeight = last ? ry + rh - oy : areas[index] / columnWidth;
        rects[index] = { x: rx, y: oy, width: columnWidth, height: Math.max(0, itemHeight) };
        oy += itemHeight;
      });
      rx += columnWidth;
      rw = Math.max(0, rw - columnWidth);
    } else {
      const rowHeight = Math.min(rh, rowArea / rw);
      let ox = rx;
      row.forEach((index, position) => {
        const last = position === row.length - 1;
        const itemWidth = last ? rx + rw - ox : areas[index] / rowHeight;
        rects[index] = { x: ox, y: ry, width: Math.max(0, itemWidth), height: rowHeight };
        ox += itemWidth;
      });
      ry += rowHeight;
      rh = Math.max(0, rh - rowHeight);
    }
  }

  return rects;
}

function inset(box: TreemapRect, padding: number): TreemapRect {
  const px = Math.min(Math.max(0, padding), box.width / 2);
  const py = Math.min(Math.max(0, padding), box.height / 2);
  return {
    x: box.x + px,
    y: box.y + py,
    width: Math.max(0, box.width - px * 2),
    height: Math.max(0, box.height - py * 2),
  };
}

function contentBox(rect: TreemapRect, padding: number, header: boolean): TreemapRect {
  const pad = Math.min(Math.max(0, padding), rect.width / 2, rect.height / 2);
  const top = header ? Math.min(TREEMAP_HEADER_HEIGHT, Math.max(0, rect.height - pad * 2 - 1)) : 0;
  return {
    x: rect.x + pad,
    y: rect.y + pad + top,
    width: Math.max(0, rect.width - pad * 2),
    height: Math.max(0, rect.height - pad * 2 - top),
  };
}

/**
 * Lay out a tree as nested rectangles.
 *
 * Depth 1 draws the top-level nodes only. A deeper node with children is drawn
 * as a parent header with its children inside it. Padding applies inside each
 * parent. Rectangles below one pixel are skipped, so the result stays readable
 * in a small host. Siblings never overlap.
 */
export function treemapLayout(
  data: readonly TreemapNode[] | undefined,
  width: number,
  height: number,
  options: TreemapLayoutOptions = {},
): TreemapLayoutNode[] {
  const boxWidth = Math.max(0, finite(width));
  const boxHeight = Math.max(0, finite(height));
  if (!(boxWidth > 0) || !(boxHeight > 0)) return [];

  const depthCap = integer(
    options.depth,
    TREEMAP_DEFAULT_DEPTH,
    TREEMAP_MIN_DEPTH,
    TREEMAP_MAX_DEPTH,
  );
  const padding = Math.max(0, finite(options.padding, TREEMAP_DEFAULT_PADDING));
  const tree = normalizeTreemap(data);
  const layout: TreemapLayoutNode[] = [];

  const place = (
    nodes: readonly NormalizedTreemapNode[],
    box: TreemapRect,
    depth: number,
    parentId: string | null,
    parentPath: readonly string[],
  ): void => {
    if (nodes.length === 0 || !(box.width > 0) || !(box.height > 0)) return;
    const visible = nodes.filter((node) => node.value > 0);
    if (visible.length === 0) return;

    const rects = squarify(
      visible.map((node) => ({ value: node.value })),
      box.x,
      box.y,
      box.width,
      box.height,
    );

    visible.forEach((node, index) => {
      const rect = rects[index];
      if (!rect || rect.width < 1 || rect.height < 1) return;
      const hasChildren = node.children.length > 0;
      const isParent = hasChildren && depth < depthCap;

      layout.push({
        id: node.id,
        label: node.label,
        value: node.value,
        depth,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        tone: node.tone,
        color: node.color,
        hasChildren,
        parentId,
        path: [...parentPath, node.label],
      });

      if (!isParent) return;
      const inner = contentBox(rect, padding, true);
      if (!(inner.width >= 1) || !(inner.height >= 1)) return;
      place(node.children, inner, depth + 1, node.id, [...parentPath, node.label]);
    });
  };

  place(tree, inset({ x: 0, y: 0, width: boxWidth, height: boxHeight }, padding), 1, null, []);
  return layout;
}

/**
 * Visible leaves in reading order.
 *
 * A leaf is a layout node that received no child rectangles. A parent whose
 * children were all too small to draw is therefore a leaf.
 */
export function treemapLeaves(
  layout: readonly TreemapLayoutNode[] | undefined,
): TreemapLayoutNode[] {
  const nodes = Array.isArray(layout) ? layout : [];
  const parents = new Set<string>();
  for (const node of nodes) {
    if (node.parentId !== null) parents.add(node.parentId);
  }
  return nodes.filter((node) => !parents.has(node.id));
}

/** Mirror a layout inside a box. Areas and reading order stay the same. */
export function mirrorTreemap(
  layout: readonly TreemapLayoutNode[] | undefined,
  width: number,
): TreemapLayoutNode[] {
  const nodes = Array.isArray(layout) ? layout : [];
  const boxWidth = Math.max(0, finite(width));
  return nodes.map((node) => ({ ...node, x: boxWidth - node.x - node.width }));
}

function visibleLeaves(
  tree: readonly NormalizedTreemapNode[],
  depth: number,
): NormalizedTreemapNode[] {
  const leaves: NormalizedTreemapNode[] = [];
  const walk = (nodes: readonly NormalizedTreemapNode[], level: number): void => {
    for (const node of nodes) {
      if (node.children.length > 0 && level < depth) {
        walk(node.children, level + 1);
      } else {
        leaves.push(node);
      }
    }
  };
  walk(tree, 1);
  return leaves;
}

/** Hidden data table rows. The first 200 rows are kept, never more. */
export function treemapTable(
  data: readonly TreemapNode[] | undefined,
  options: TreemapTableOptions = {},
): TreemapTableModel {
  const depth = integer(options.depth, TREEMAP_DEFAULT_DEPTH, TREEMAP_MIN_DEPTH, TREEMAP_MAX_DEPTH);
  const limit = integer(options.maxRows, TREEMAP_TABLE_LIMIT, 1, TREEMAP_TABLE_LIMIT);
  const tree = normalizeTreemap(data);
  const total = tree.reduce((sum, node) => sum + node.value, 0);
  const leaves = visibleLeaves(tree, depth);
  const capped = leaves.length > limit;
  const title = (options.caption ?? "").trim() || "Treemap";

  return {
    caption: capped ? `${title}. Showing the first ${limit} of ${leaves.length} tiles.` : title,
    columns: ["Node", "Value", "Share"],
    rows: leaves.slice(0, limit).map((node) => ({
      id: node.id,
      label: node.path.join(" / "),
      value: node.value,
      share: total > 0 ? node.value / total : 0,
    })),
  };
}

/** Total, visible leaf count and the largest visible leaf. */
export function treemapSummary(
  data: readonly TreemapNode[] | undefined,
  options: TreemapSummaryOptions = {},
): TreemapSummary {
  const depth = integer(options.depth, TREEMAP_DEFAULT_DEPTH, TREEMAP_MIN_DEPTH, TREEMAP_MAX_DEPTH);
  const tree = normalizeTreemap(data);
  const total = tree.reduce((sum, node) => sum + node.value, 0);
  const leaves = visibleLeaves(tree, depth);
  let largest: NormalizedTreemapNode | null = null;

  for (const leaf of leaves) {
    if (!largest || leaf.value > largest.value) largest = leaf;
  }

  return {
    total,
    leaves: leaves.length,
    largest:
      largest === null
        ? null
        : {
            id: largest.id,
            label: largest.label,
            value: largest.value,
            share: total > 0 ? largest.value / total : 0,
            path: [...largest.path],
          },
  };
}
