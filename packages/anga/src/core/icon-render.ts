import type { IconNode } from "@prastavna/icons/core";
import { nothing, svg, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";

import "./icon-set.ts";
import { resolveIcon, type IconDefinition } from "./icons.ts";

function styleAttributes(node: IconNode) {
  const attrs = node.attrs;
  return {
    fill: attrs.fill,
    opacity: attrs.opacity,
    stroke: attrs.stroke,
    "stroke-linecap": attrs["stroke-linecap"],
    "stroke-linejoin": attrs["stroke-linejoin"],
    "stroke-width": attrs["stroke-width"],
    transform: attrs.transform,
    "fill-rule": attrs["fill-rule"],
    "clip-rule": attrs["clip-rule"],
  };
}

function nodeTemplate(node: IconNode): TemplateResult | typeof nothing {
  const style = styleAttributes(node);

  switch (node.tag) {
    case "path":
      return svg`<path
        d=${ifDefined(node.attrs.d)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
        fill-rule=${ifDefined(style["fill-rule"])}
        clip-rule=${ifDefined(style["clip-rule"])}
      />`;
    case "circle":
      return svg`<circle
        cx=${ifDefined(node.attrs.cx)}
        cy=${ifDefined(node.attrs.cy)}
        r=${ifDefined(node.attrs.r)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      />`;
    case "ellipse":
      return svg`<ellipse
        cx=${ifDefined(node.attrs.cx)}
        cy=${ifDefined(node.attrs.cy)}
        rx=${ifDefined(node.attrs.rx)}
        ry=${ifDefined(node.attrs.ry)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      />`;
    case "line":
      return svg`<line
        x1=${ifDefined(node.attrs.x1)}
        x2=${ifDefined(node.attrs.x2)}
        y1=${ifDefined(node.attrs.y1)}
        y2=${ifDefined(node.attrs.y2)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      />`;
    case "polygon":
      return svg`<polygon
        points=${ifDefined(node.attrs.points)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      />`;
    case "polyline":
      return svg`<polyline
        points=${ifDefined(node.attrs.points)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      />`;
    case "rect":
      return svg`<rect
        x=${ifDefined(node.attrs.x)}
        y=${ifDefined(node.attrs.y)}
        width=${ifDefined(node.attrs.width)}
        height=${ifDefined(node.attrs.height)}
        rx=${ifDefined(node.attrs.rx)}
        ry=${ifDefined(node.attrs.ry)}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-linecap=${ifDefined(style["stroke-linecap"])}
        stroke-linejoin=${ifDefined(style["stroke-linejoin"])}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      />`;
    case "text":
      return svg`<text
        x=${ifDefined(node.attrs.x)}
        y=${ifDefined(node.attrs.y)}
        font-family=${ifDefined(node.attrs["font-family"])}
        font-size=${ifDefined(node.attrs["font-size"])}
        text-anchor=${ifDefined(node.attrs["text-anchor"])}
        fill=${ifDefined(style.fill)}
        opacity=${ifDefined(style.opacity)}
        stroke=${ifDefined(style.stroke)}
        stroke-width=${ifDefined(style["stroke-width"])}
        transform=${ifDefined(style.transform)}
      >${node.text ?? nothing}</text>`;
    case "use":
      return svg`<use
        href=${ifDefined(node.attrs.href)}
        x=${ifDefined(node.attrs.x)}
        y=${ifDefined(node.attrs.y)}
        width=${ifDefined(node.attrs.width)}
        height=${ifDefined(node.attrs.height)}
      />`;
    default:
      return nothing;
  }
}

export interface IconRenderOptions {
  variant?: string;
  part?: string;
  class?: string;
  strokeWidth?: number;
}

/** Render a resolved icon definition as inline SVG. */
export function renderIcon(
  icon: IconDefinition,
  options: { part?: string; class?: string; strokeWidth?: number } = {},
): TemplateResult {
  const filled = icon.variant === "filled";

  return svg`<svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox=${icon.viewBox}
    part=${ifDefined(options.part)}
    class=${options.class ? `anga-icon ${options.class}` : "anga-icon"}
    fill=${filled ? "currentColor" : "none"}
    stroke=${filled ? "none" : "currentColor"}
    stroke-width=${filled ? nothing : (options.strokeWidth ?? 2)}
    stroke-linecap=${filled ? nothing : "round"}
    stroke-linejoin=${filled ? nothing : "round"}
    aria-hidden="true"
    focusable="false"
  >${icon.nodes.map(nodeTemplate)}</svg>`;
}

/**
 * Find an icon by name and render it. Returns `nothing` when the name is not
 * registered, so a missing icon cannot break a surrounding control.
 */
export function iconTemplate(
  name: string,
  options: IconRenderOptions = {},
): TemplateResult | typeof nothing {
  const icon = resolveIcon(name, options.variant);
  if (!icon) return nothing;
  return renderIcon(icon, {
    part: options.part,
    class: options.class,
    strokeWidth: options.strokeWidth,
  });
}
