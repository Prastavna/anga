import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import {
  approximateTextWidth,
  chartStyles,
  clamp,
  clampTooltip,
  formatValue,
  round2,
  type ChartFormat,
} from "../chart/core/index.ts";
import {
  TREEMAP_DEFAULT_DEPTH,
  TREEMAP_DEFAULT_PADDING,
  TREEMAP_HEADER_HEIGHT,
  TREEMAP_MAX_DEPTH,
  TREEMAP_MIN_DEPTH,
  mirrorTreemap,
  treemapLayout,
  treemapLeaves,
  treemapSummary,
  treemapTable,
  type TreemapLayoutNode,
  type TreemapNode,
  type TreemapSummary,
} from "../chart/core/treemap.ts";
import { treemapChartManifest } from "./manifest.ts";

/** Fixed view width used before the first measurement. */
const FALLBACK_WIDTH = 640;
/** Approximate label type size in view units. */
const LABEL_SIZE = 12;
/** Inset between a tile edge and its label. */
const LABEL_INSET = 5;
/** Distance between the label and value lines. */
const LABEL_LINE = 14;
/** Smallest tile width that can hold a one-character label. */
const MIN_LABEL_WIDTH = 22;
/** Smallest tile height that can hold one label line. */
const MIN_LABEL_HEIGHT = 14;
/** Smallest tile height that can hold a label and a value line. */
const MIN_VALUE_HEIGHT = 28;

export interface TreemapNodeSelectDetail {
  id: string;
  label: string;
  value: number;
  depth: number;
  share: number;
  path: string[];
}

interface TreemapView {
  width: number;
  height: number;
  total: number;
  drawn: TreemapLayoutNode[];
  byId: Map<string, TreemapLayoutNode>;
  leaves: TreemapLayoutNode[];
}

function finite(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/**
 * A native SVG treemap with nested rectangles, a hidden data table and a
 * visible summary.
 *
 * The static image uses role img. Interactive mode adds one tab stop, arrow-key
 * movement between visible leaves, a tooltip, a polite live region and pointer
 * selection. RTL mirrors x only, so text stays upright.
 */
export class AngaTreemapChart extends AngaElement {
  static override manifest = treemapChartManifest;

  static override properties = {
    data: { type: Array, attribute: false },
    label: { type: String },
    height: { type: Number },
    depth: { type: Number },
    padding: { type: Number },
    showLabels: { type: Boolean, attribute: "show-labels", reflect: true },
    showValues: { type: Boolean, attribute: "show-values", reflect: true },
    format: { type: String, reflect: true },
    currency: { type: String },
    locale: { type: String },
    interactive: { type: Boolean, reflect: true },
    emptyText: { type: String, attribute: "empty-text" },
    loading: { type: Boolean, reflect: true },
  };

  declare data: TreemapNode[];
  declare label: string;
  declare height: number;
  declare depth: number;
  declare padding: number;
  declare showLabels: boolean;
  declare showValues: boolean;
  declare format: string;
  declare currency: string;
  declare locale: string;
  declare interactive: boolean;
  declare emptyText: string;
  declare loading: boolean;

  private readonly helpId = nextId("anga-treemap-help");
  private readonly summaryId = nextId("anga-treemap-summary");
  private view: TreemapView | null = null;
  private measuredWidth = 0;
  private resizeObserver: ResizeObserver | null = null;
  private activeId: string | null = null;
  private hoverId: string | null = null;
  private activeSource: "pointer" | "keyboard" = "keyboard";

  constructor() {
    super();
    this.data = [];
    this.label = "Treemap";
    this.height = 300;
    this.depth = TREEMAP_DEFAULT_DEPTH;
    this.padding = TREEMAP_DEFAULT_PADDING;
    this.showLabels = true;
    this.showValues = true;
    this.format = "number";
    this.currency = "USD";
    this.locale = "";
    this.interactive = false;
    this.emptyText = "No data";
    this.loading = false;
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .treemap {
        min-inline-size: 0;
      }

      .plot {
        position: relative;
        block-size: var(--anga-chart-height, 300px);
        touch-action: pan-y;
      }

      .svg {
        display: block;
        block-size: 100%;
      }

      .node,
      .legend-swatch {
        --anga-node-color: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .node[data-tone="series-2"],
      .legend-swatch[data-tone="series-2"] {
        --anga-node-color: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .node[data-tone="series-3"],
      .legend-swatch[data-tone="series-3"] {
        --anga-node-color: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .node[data-tone="series-4"],
      .legend-swatch[data-tone="series-4"] {
        --anga-node-color: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .node[data-tone="series-5"],
      .legend-swatch[data-tone="series-5"] {
        --anga-node-color: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .node[data-tone="series-6"],
      .legend-swatch[data-tone="series-6"] {
        --anga-node-color: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .node[data-tone="gain"],
      .legend-swatch[data-tone="gain"] {
        --anga-node-color: var(--anga-color-gain);
      }

      .node[data-tone="danger"],
      .legend-swatch[data-tone="danger"] {
        --anga-node-color: var(--anga-color-danger);
      }

      .node[data-tone="muted"],
      .legend-swatch[data-tone="muted"] {
        --anga-node-color: var(--anga-color-fg-muted);
      }

      .node[data-tone="pending"],
      .legend-swatch[data-tone="pending"] {
        --anga-node-color: var(--anga-color-pending);
      }

      .node[data-tone="carbon"],
      .legend-swatch[data-tone="carbon"] {
        --anga-node-color: var(--anga-color-carbon);
      }

      .node[data-tone="accent"],
      .legend-swatch[data-tone="accent"] {
        --anga-node-color: var(--anga-color-accent);
      }

      .node {
        fill: var(--anga-chart-color, var(--anga-node-color));
        fill-opacity: var(--anga-chart-treemap-opacity, 0.38);
        stroke: var(--anga-chart-bg, var(--anga-color-bg));
        stroke-width: 1;
        shape-rendering: crispEdges;
        transition: fill-opacity var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      .node:hover {
        fill-opacity: var(--anga-chart-treemap-hover-opacity, 0.58);
      }

      .node[data-parent="true"] {
        fill: var(--anga-chart-muted, var(--anga-color-fg-muted));
        fill-opacity: var(--anga-chart-treemap-parent-opacity, 0.2);
        stroke: var(--anga-color-border-strong);
      }

      .label {
        fill: var(--anga-chart-label, var(--anga-color-fg));
        font-size: var(--anga-font-size-xs, 0.75rem);
        pointer-events: none;
      }

      .label[data-parent="true"] {
        font-weight: 600;
      }

      .value {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }

      .focus-ring {
        fill: none;
        stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        stroke-width: var(--anga-focus-ring-width, 2px);
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }

      .legend-name {
        overflow: hidden;
        max-inline-size: 12rem;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .legend-item {
        cursor: default;
      }

      .summary {
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.35;
      }

      .treemap-tooltip {
        white-space: normal;
      }

      .plot > .empty,
      .plot > .loading {
        position: absolute;
        inset: 0;
        z-index: var(--anga-z-raised, 1);
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .table {
        border-collapse: collapse;
      }

      @media (prefers-reduced-motion: reduce) {
        .node {
          transition: none;
        }
      }

      @media (forced-colors: active) {
        .node {
          fill: Canvas;
          stroke: CanvasText;
        }

        .node[data-parent="true"] {
          fill: Canvas;
          stroke: CanvasText;
        }

        .label,
        .value {
          fill: CanvasText;
        }

        .legend-swatch {
          forced-color-adjust: none;
        }
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.startObserving();
  }

  override disconnectedCallback(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    super.disconnectedCallback();
  }

  override firstUpdated(): void {
    this.startObserving();
  }

  override updated(): void {
    const view = this.view;
    if (!this.interactive || !view || view.leaves.length === 0) {
      this.activeId = null;
      this.hoverId = null;
      this.activeSource = "keyboard";
    } else if (this.activeId !== null && !view.byId.has(this.activeId)) {
      this.activeId = null;
    }

    this.syncOverlay(false);
    this.restoreStatus();
  }

  override render() {
    const rtl = getDirection(this) === "rtl";
    const height = this.effectiveHeight;
    const width = this.measuredWidth > 0 ? this.measuredWidth : FALLBACK_WIDTH;
    const depth = this.depthCap;
    const layout = treemapLayout(this.data, width, height, {
      depth,
      padding: this.paddingSetting,
    });
    const drawn = rtl ? mirrorTreemap(layout, width) : layout;
    const leaves = treemapLeaves(layout);
    const summary = treemapSummary(this.data, { depth });
    const table = treemapTable(this.data, { caption: this.label, depth });
    const parents = new Set<string>();
    const byId = new Map<string, TreemapLayoutNode>();
    for (const node of layout) {
      if (node.parentId !== null) parents.add(node.parentId);
    }
    for (const node of drawn) byId.set(node.id, node);

    this.view = {
      width,
      height,
      total: summary.total,
      drawn,
      byId,
      leaves,
    };

    const empty = layout.length === 0;
    const state = this.loading ? "loading" : empty ? "empty" : "ready";
    const bodyHidden = state !== "ready";
    const description = this.interactive ? this.helpId : this.summaryId;
    const legend = layout.filter((node) => node.depth === 1);

    const nodes = drawn.map((node) => {
      const parent = parents.has(node.id);
      return svg`
        <rect
          part=${parent ? "node" : "node leaf"}
          class="node"
          data-tone=${node.tone}
          data-node-id=${node.id}
          data-depth=${node.depth}
          data-parent=${parent ? "true" : "false"}
          x=${node.x}
          y=${node.y}
          width=${node.width}
          height=${node.height}
          style=${styleMap(node.color ? { "--anga-chart-color": node.color } : {})}
        ></rect>
      `;
    });

    const labels = drawn.map((node) => {
      const parent = parents.has(node.id);
      const lineY = parent
        ? node.y + Math.min(TREEMAP_HEADER_HEIGHT, node.height) / 2 + 1
        : node.y + LABEL_LINE - 2;
      const labelFits =
        this.showLabels &&
        !bodyHidden &&
        node.width >= MIN_LABEL_WIDTH &&
        node.height >= MIN_LABEL_HEIGHT &&
        approximateTextWidth(node.label, LABEL_SIZE) + LABEL_INSET * 2 <= node.width;
      const value = this.valueText(node.value);
      const valueWidth = approximateTextWidth(value, LABEL_SIZE) + LABEL_INSET * 2;
      const inlineValue =
        this.showValues &&
        parent &&
        labelFits &&
        node.width >= approximateTextWidth(node.label, LABEL_SIZE) + valueWidth + LABEL_INSET * 4;
      const stackedValue =
        this.showValues &&
        !parent &&
        labelFits &&
        node.height >= MIN_VALUE_HEIGHT &&
        valueWidth <= node.width;

      return svg`
        <text
          part="label"
          class="label"
          data-parent=${parent ? "true" : "false"}
          x=${node.x + LABEL_INSET}
          y=${lineY}
          dominant-baseline="middle"
          aria-hidden="true"
          ?hidden=${!labelFits}
        >
          ${node.label}
        </text>
        ${
          inlineValue
            ? svg`
              <text
                part="value"
                class="value"
                x=${node.x + node.width - LABEL_INSET}
                y=${lineY}
                text-anchor="end"
                dominant-baseline="middle"
                aria-hidden="true"
              >
                ${value}
              </text>
            `
            : nothing
        }
        ${
          stackedValue
            ? svg`
              <text
                part="value"
                class="value"
                x=${node.x + LABEL_INSET}
                y=${lineY + LABEL_LINE}
                dominant-baseline="middle"
                aria-hidden="true"
              >
                ${value}
              </text>
            `
            : nothing
        }
      `;
    });

    return html`
      <div part="root" class="chart treemap" dir=${rtl ? "rtl" : "ltr"} data-state=${state}>
        <div
          part="plot"
          class="plot"
          style=${styleMap({ "--anga-chart-height": `${height}px` })}
          role=${this.interactive ? "application" : "img"}
          aria-label=${this.interactive ? `${this.label}. Interactive treemap.` : this.label}
          aria-describedby=${description}
          tabindex=${this.interactive ? "0" : nothing}
          @keydown=${this.handleKeydown}
          @focus=${this.handleFocus}
          @blur=${this.handleBlur}
          @pointermove=${this.handlePointerMove}
          @pointerleave=${this.handlePointerLeave}
          @click=${this.handleClick}
        >
          <svg
            part="svg"
            class="svg"
            viewBox="0 0 ${width} ${height}"
            preserveAspectRatio="none"
            width="100%"
            height=${height}
            aria-hidden="true"
            focusable="false"
          >
            <g class="nodes" ?hidden=${bodyHidden}>${bodyHidden ? nothing : nodes}</g>
            <g class="labels" ?hidden=${bodyHidden || !this.showLabels}>
              ${bodyHidden ? nothing : labels}
            </g>
            <rect
              part="focus-ring"
              class="focus-ring"
              x="0"
              y="0"
              width="0"
              height="0"
              hidden
            ></rect>
          </svg>
          <div
            part="tooltip"
            class="tooltip treemap-tooltip"
            aria-hidden="true"
            hidden
            @pointerdown=${this.stopEvent}
          ></div>
          <p part="empty" class="empty" ?hidden=${state !== "empty"}>${this.emptyText}</p>
          <p part="loading" class="loading" role="status" ?hidden=${state !== "loading"}>Loading</p>
        </div>
        <div part="legend" class="legend" ?hidden=${bodyHidden || legend.length === 0}>
          ${legend.map(
            (node) => html`
              <span
                part="legend-item"
                class="legend-item"
                data-node-id=${node.id}
                data-tone=${node.tone}
                style=${styleMap(node.color ? { "--anga-chart-color": node.color } : {})}
              >
                <span
                  part="legend-swatch"
                  class="legend-swatch"
                  data-tone=${node.tone}
                  aria-hidden="true"
                ></span>
                <span class="legend-name">${node.label}</span>
                <span class="legend-value">${this.valueText(node.value)}</span>
              </span>
            `,
          )}
        </div>
        <p part="summary" id=${this.summaryId} class="summary">
          ${this.summaryText(empty, summary)}
        </p>
        <p part="instructions" class="visually-hidden" id=${this.helpId}>
          Use the arrow keys to move between tiles. Home and End jump to the first and last tile.
          Press Enter to announce the active tile and select it, and Escape to clear it.
        </p>
        <p
          part="status"
          class="visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        ></p>
        <table part="table" class="table visually-hidden">
          <caption>
            ${table.caption}
          </caption>
          <thead>
            <tr>
              ${table.columns.map((column) => html`<th scope="col">${column}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${table.rows.map(
              (row) => html`
                <tr>
                  <th scope="row">${row.label}</th>
                  <td>${this.valueText(row.value)}</td>
                  <td>${this.shareText(row.share)}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private get effectiveHeight(): number {
    return Math.max(120, Math.round(finite(this.height, 300)));
  }

  private get depthCap(): number {
    return clamp(
      Math.round(finite(this.depth, TREEMAP_DEFAULT_DEPTH)),
      TREEMAP_MIN_DEPTH,
      TREEMAP_MAX_DEPTH,
    );
  }

  private get paddingSetting(): number {
    return Math.max(0, finite(this.padding, TREEMAP_DEFAULT_PADDING));
  }

  private get formatKind(): ChartFormat {
    return this.format === "percent" || this.format === "compact" || this.format === "currency"
      ? this.format
      : "number";
  }

  private valueText(value: number): string {
    try {
      return formatValue(value, {
        locale: this.locale || undefined,
        format: this.formatKind,
        currency: this.currency || undefined,
        maximumFractionDigits: 2,
      });
    } catch {
      return String(value);
    }
  }

  private shareText(share: number): string {
    try {
      return formatValue(share, {
        locale: this.locale || undefined,
        format: "percent",
        maximumFractionDigits: 1,
      });
    } catch {
      return String(share);
    }
  }

  private summaryText(empty: boolean, summary: TreemapSummary): string {
    const title = this.label.trim() || "Treemap";
    if (empty) return `${title}. ${this.emptyText || "No data"}`;

    const parts = [
      `${title}.`,
      `${summary.leaves} tiles.`,
      `Total ${this.valueText(summary.total)}.`,
    ];
    if (summary.largest) {
      parts.push(
        `Largest ${summary.largest.path.join(" / ")} at ` +
          `${this.valueText(summary.largest.value)} (${this.shareText(summary.largest.share)}).`,
      );
    }
    return parts.join(" ");
  }

  private nodeAtPointer(event: { clientX: number; clientY: number }): TreemapLayoutNode | null {
    const view = this.view;
    const element = this.renderRoot.querySelector<SVGSVGElement>('[part="svg"]');
    if (!view || !element) return null;
    const rect = element.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;

    const x = ((event.clientX - rect.left) / rect.width) * view.width;
    const y = ((event.clientY - rect.top) / rect.height) * view.height;
    if (x < 0 || y < 0 || x > view.width || y > view.height) return null;

    // Deepest rectangle first. A leaf sits after its parent in draw order.
    for (let index = view.drawn.length - 1; index >= 0; index -= 1) {
      const node = view.drawn[index];
      if (x >= node.x && x <= node.x + node.width && y >= node.y && y <= node.y + node.height) {
        return node;
      }
    }
    return null;
  }

  private readonly handleFocus = (): void => {
    const view = this.view;
    if (!this.interactive || this.loading || !view || view.leaves.length === 0) return;
    this.activeSource = "keyboard";
    if (this.activeId === null) this.activeId = view.leaves[0]?.id ?? null;
    this.syncOverlay(true);
  };

  private readonly handleBlur = (): void => {
    if (this.activeId === null) return;
    this.activeId = null;
    this.hoverId = null;
    this.activeSource = "keyboard";
    this.syncOverlay(false);
    this.announce("");
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const view = this.view;
    if (!this.interactive || this.loading || !view) return;
    const leaves = view.leaves;
    if (leaves.length === 0) return;

    const keys = [
      "ArrowRight",
      "ArrowLeft",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "Enter",
      " ",
      "Escape",
    ];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    const current =
      this.activeId === null ? -1 : leaves.findIndex((leaf) => leaf.id === this.activeId);
    this.activeSource = "keyboard";

    if (event.key === "Escape") {
      this.activeId = null;
      this.hoverId = null;
      this.syncOverlay(false);
      this.announce("");
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      const index = current < 0 ? 0 : current;
      const node = leaves[index];
      if (!node) return;
      this.activeId = node.id;
      this.syncOverlay(true);
      this.emitNodeSelect(node);
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      const index = event.key === "Home" ? 0 : leaves.length - 1;
      const node = leaves[index];
      if (!node) return;
      this.activeId = node.id;
      this.syncOverlay(true);
      return;
    }

    const rtl = getDirection(this) === "rtl";
    const step =
      event.key === "ArrowRight"
        ? rtl
          ? -1
          : 1
        : event.key === "ArrowLeft"
          ? rtl
            ? 1
            : -1
          : event.key === "ArrowDown"
            ? 1
            : -1;
    const index = current < 0 ? 0 : clamp(current + step, 0, leaves.length - 1);
    const node = leaves[index];
    if (!node) return;
    this.activeId = node.id;
    this.syncOverlay(true);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive || this.loading) return;
    const node = this.nodeAtPointer(event);
    if (!node || node.id === this.hoverId) return;
    this.hoverId = node.id;
    this.activeId = node.id;
    this.activeSource = "pointer";
    this.syncOverlay(false);
    this.emitNodeSelect(node);
  };

  private readonly handlePointerLeave = (): void => {
    if (this.activeSource !== "pointer") return;
    this.activeId = null;
    this.hoverId = null;
    this.syncOverlay(false);
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (!this.interactive || this.loading) return;
    const node = this.nodeAtPointer(event);
    if (!node) return;
    this.activeId = node.id;
    this.activeSource = "pointer";
    this.syncOverlay(true);
    this.emitNodeSelect(node);
  };

  private readonly stopEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private syncOverlay(announce: boolean): void {
    const root = this.renderRoot;
    const view = this.view;
    const ring = root.querySelector<SVGRectElement>('[part="focus-ring"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    if (!ring || !tooltip) return;

    const node = view && this.activeId !== null ? (view.byId.get(this.activeId) ?? null) : null;
    if (!this.interactive || this.loading || !view || !node) {
      ring.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    ring.removeAttribute("hidden");
    ring.setAttribute("x", String(node.x));
    ring.setAttribute("y", String(node.y));
    ring.setAttribute("width", String(node.width));
    ring.setAttribute("height", String(node.height));

    tooltip.replaceChildren(this.tooltipContent(node));
    tooltip.hidden = false;

    const element = root.querySelector<SVGSVGElement>('[part="svg"]');
    const plot = root.querySelector<HTMLElement>('[part="plot"]');
    if (element && plot) {
      this.positionTooltip(tooltip, element, plot, node, view.width, view.height);
    }

    if (announce) this.announceNode(node);
    else if (this.activeSource === "pointer") {
      const status = root.querySelector<HTMLElement>('[part="status"]');
      if (status) status.textContent = "";
    }
  }

  private positionTooltip(
    tooltip: HTMLElement,
    element: SVGSVGElement,
    plot: HTMLElement,
    node: TreemapLayoutNode,
    viewWidth: number,
    viewHeight: number,
  ): void {
    const svgRect = element.getBoundingClientRect();
    const plotRect = plot.getBoundingClientRect();
    const anchorLocalX = node.x + node.width / 2;
    const anchorLocalY = node.y + node.height / 2;
    if (svgRect.width <= 0 || svgRect.height <= 0) {
      tooltip.style.left = `${round2((anchorLocalX / viewWidth) * 100)}%`;
      tooltip.style.top = `${round2((anchorLocalY / viewHeight) * 100)}%`;
      return;
    }

    const anchorX = svgRect.left - plotRect.left + (anchorLocalX / viewWidth) * svgRect.width;
    const anchorY = svgRect.top - plotRect.top + (anchorLocalY / viewHeight) * svgRect.height;
    const position = clampTooltip(
      anchorX,
      anchorY,
      { x: 0, y: 0, width: tooltip.offsetWidth || 180, height: tooltip.offsetHeight || 64 },
      {
        x: 0,
        y: 0,
        width: plotRect.width || svgRect.width,
        height: plotRect.height || svgRect.height,
      },
      8,
    );
    tooltip.style.left = `${position.x}px`;
    tooltip.style.top = `${position.y}px`;
  }

  private tooltipContent(node: TreemapLayoutNode): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const title = doc.createElement("div");
    title.className = "tooltip-title";
    title.textContent = node.path.join(" / ");
    fragment.append(title);

    const valueRow = doc.createElement("div");
    valueRow.className = "tooltip-row";
    const valueName = doc.createElement("span");
    valueName.textContent = "Value";
    const value = doc.createElement("span");
    value.className = "tooltip-value";
    value.textContent = this.valueText(node.value);
    valueRow.append(valueName, value);
    fragment.append(valueRow);

    const shareRow = doc.createElement("div");
    shareRow.className = "tooltip-row";
    const shareName = doc.createElement("span");
    shareName.textContent = "Share";
    const share = doc.createElement("span");
    share.className = "tooltip-value";
    const total = this.view?.total ?? 0;
    share.textContent = this.shareText(total > 0 ? node.value / total : 0);
    shareRow.append(shareName, share);
    fragment.append(shareRow);

    return fragment;
  }

  private announceNode(node: TreemapLayoutNode): void {
    const view = this.view;
    if (!view) return;
    const total = view.total;
    const share = total > 0 ? node.value / total : 0;
    const index = view.leaves.findIndex((leaf) => leaf.id === node.id);
    const position =
      index >= 0 ? `Tile ${index + 1} of ${view.leaves.length}.` : `Depth ${node.depth}.`;
    this.announce(
      `${node.path.join(", ")}. ${this.valueText(node.value)}. ` +
        `${this.shareText(share)} of total. ${position}`,
    );
  }

  private restoreStatus(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (!status || status.textContent || !this.interactive) return;
    if (this.activeSource !== "keyboard" || this.activeId === null) return;
    const node = this.view?.byId.get(this.activeId);
    if (node) this.announceNode(node);
  }

  private emitNodeSelect(node: TreemapLayoutNode): void {
    const total = this.view?.total ?? 0;
    this.emit<TreemapNodeSelectDetail>("node-select", {
      id: node.id,
      label: node.label,
      value: node.value,
      depth: node.depth,
      share: total > 0 ? node.value / total : 0,
      path: [...node.path],
    });
  }

  private announce(message: string): void {
    const live = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (live) live.textContent = message;
  }

  private startObserving(): void {
    if (this.resizeObserver) {
      this.measure();
      return;
    }
    if (typeof ResizeObserver !== "function") {
      this.measure();
      return;
    }
    const plot = this.renderRoot.querySelector(".plot");
    if (!plot) return;
    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(plot);
  }

  private measure(): void {
    const plot = this.renderRoot.querySelector<HTMLElement>(".plot");
    if (!plot) return;
    const width = plot.clientWidth || plot.getBoundingClientRect().width;
    if (!(width > 0)) return;
    const rounded = Math.round(width * 100) / 100;
    if (Math.abs(rounded - this.measuredWidth) < 0.5) return;
    this.measuredWidth = rounded;
    this.requestUpdate();
  }
}

defineElement("anga-treemap-chart", AngaTreemapChart);

export type { TreemapNode };
