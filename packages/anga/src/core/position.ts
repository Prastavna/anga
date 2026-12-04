/**
 * Small anchor-positioning helper for top-layer surfaces (menu panels,
 * tooltips, combobox listboxes).
 *
 * It is intentionally dependency-free and measures in viewport coordinates:
 * the surface is already in the top layer, so `position: fixed` is correct and
 * escapes every `overflow` ancestor. Flipping keeps the surface on screen; it
 * is not a full collision-avoidance engine.
 */
export type Side = "top" | "bottom" | "left" | "right";
export type Alignment = "start" | "center" | "end";
export type Placement = Side | `${Side}-${Alignment}`;

function split(placement: Placement): [Side, Alignment] {
  const [side, alignment] = placement.split("-") as [Side, Alignment | undefined];
  return [side, alignment ?? "center"];
}

/**
 * Position `floating` against `anchor`, clamped to the viewport. Safe to call
 * before layout: it simply does nothing when the surface has no box yet.
 */
export function positionFloating(
  floating: HTMLElement,
  anchor: Element,
  placement: Placement = "bottom-start",
  offset = 6,
): void {
  if (typeof window === "undefined") return;

  const a = anchor.getBoundingClientRect();

  // Leave the UA popover box (`inset: 0`) before measuring. A fixed popover
  // with `inline-size: auto` stretches to the viewport while its insets are
  // still 0, so measuring first reads the viewport width and the horizontal
  // clamp pins the surface to the left edge on its first open.
  Object.assign(floating.style, { position: "fixed", inset: "auto", margin: "0" });

  const f = floating.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const [initialSide, alignment] = split(placement);
  let side = initialSide;

  // Flip to the opposite side when the preferred one would overflow.
  if (side === "bottom" && a.bottom + offset + f.height > vh && a.top - offset - f.height >= 0) {
    side = "top";
  } else if (
    side === "top" &&
    a.top - offset - f.height < 0 &&
    a.bottom + offset + f.height <= vh
  ) {
    side = "bottom";
  } else if (
    side === "right" &&
    a.right + offset + f.width > vw &&
    a.left - offset - f.width >= 0
  ) {
    side = "left";
  } else if (side === "left" && a.left - offset - f.width < 0 && a.right + offset + f.width <= vw) {
    side = "right";
  }

  const rtl = getComputedStyle(anchor).direction === "rtl";
  let top: number;
  let left: number;

  if (side === "top" || side === "bottom") {
    top = side === "bottom" ? a.bottom + offset : a.top - offset - f.height;
    if (alignment === "center") {
      left = a.left + (a.width - f.width) / 2;
    } else {
      const start = rtl ? a.right - f.width : a.left;
      const end = rtl ? a.left : a.right - f.width;
      left = alignment === "start" ? start : end;
    }
  } else {
    left = side === "right" ? a.right + offset : a.left - offset - f.width;
    top =
      alignment === "start"
        ? a.top
        : alignment === "end"
          ? a.bottom - f.height
          : a.top + (a.height - f.height) / 2;
  }

  left = Math.min(Math.max(8, left), Math.max(8, vw - f.width - 8));
  top = Math.min(Math.max(8, top), Math.max(8, vh - f.height - 8));

  Object.assign(floating.style, {
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
  });
  floating.dataset.placement = side;
}
