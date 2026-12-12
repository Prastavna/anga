/**
 * Layout helpers.
 *
 * The element measures the plot and passes the result here. Tests pass explicit
 * dimensions, so the same maths runs without a browser.
 */

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PlotBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TooltipBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FALLBACK_WIDTH = 640;

export function fallbackWidth(height: number, aspect = 0): number {
  if (aspect > 0) return Math.round(height * aspect);
  return FALLBACK_WIDTH;
}

export function plotBox(width: number, height: number, insets: Insets): PlotBox {
  const w = Math.max(0, width - insets.left - insets.right);
  const h = Math.max(0, height - insets.top - insets.bottom);
  return { x: insets.left, y: insets.top, width: w, height: h };
}

/** Approximate text width without a DOM. Used for label stride only. */
export function approximateTextWidth(text: string, fontSize = 12): number {
  let units = 0;
  for (const character of text) {
    units += character.charCodeAt(0) > 0x2e80 ? 2 : 1;
  }
  return units * fontSize * 0.55;
}

/** How many labels fit before one must be skipped. */
export function labelStride(labels: readonly string[], stepPx: number, fontSize = 12): number {
  if (labels.length === 0 || stepPx <= 0) return 1;
  const widest = labels.reduce(
    (max, label) => Math.max(max, approximateTextWidth(label, fontSize)),
    0,
  );
  return Math.max(1, Math.ceil((widest + 12) / stepPx));
}

export function visibleLabelIndex(index: number, count: number, stride: number): boolean {
  if (index === 0 || index === count - 1) return true;
  return index % stride === 0;
}

export function mirrorX(x: number, width: number, rtl: boolean): number {
  return rtl ? width - x : x;
}

/** Clamp a tooltip inside the plot. The anchor is the point, not the corner. */
export function clampTooltip(
  anchorX: number,
  anchorY: number,
  tooltip: TooltipBox,
  bounds: PlotBox,
  gap = 12,
): { x: number; y: number } {
  let x = anchorX - tooltip.width / 2;
  let y = anchorY - tooltip.height - gap;

  if (y < bounds.y) y = anchorY + gap;
  if (y + tooltip.height > bounds.y + bounds.height) {
    y = Math.max(bounds.y, bounds.y + bounds.height - tooltip.height);
  }
  if (x < bounds.x) x = bounds.x;
  if (x + tooltip.width > bounds.x + bounds.width) {
    x = Math.max(bounds.x, bounds.x + bounds.width - tooltip.width);
  }
  return { x, y };
}

/** Axis label text alignment. RTL swaps the end anchors. */
export function tickAnchor(index: number, count: number, rtl: boolean): "start" | "middle" | "end" {
  if (count <= 1) return "middle";
  if (index === 0) return rtl ? "end" : "start";
  if (index === count - 1) return rtl ? "start" : "end";
  return "middle";
}
