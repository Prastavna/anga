import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import {
  chartStyles,
  clamp,
  clampTooltip,
  formatTick,
  formatValue,
  tickDecimals,
  type ChartFormat,
} from "../chart/core/index.ts";
import {
  WATERFALL_DEFAULT_HEIGHT,
  WATERFALL_DEFAULT_WIDTH,
  WATERFALL_MIN_HEIGHT,
  WATERFALL_TABLE_MAX_ROWS,
  waterfallGeometry,
  waterfallSummary,
  waterfallTable,
  type WaterfallBarGeometry,
  type WaterfallGeometry,
  type WaterfallItem,
  type WaterfallType,
} from "../chart/core/waterfall.ts";
import { waterfallChartManifest } from "./manifest.ts";

/** Public input item shape, re-exported so consumers need one import. */
export type WaterfallChartItem = WaterfallItem;

export interface WaterfallBarSelectDetail {
  id: string;
  label: string;
  value: number;
  type: WaterfallType;
  start: number;
  end: number;
  index: number;
}

function finite(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function percentOf(value: number, total: number): string {
  if (!(total > 0)) return "0%";
  return `${Math.round((value / total) * 10000) / 100}%`;
}

/**
 * A native SVG waterfall chart.
 *
 * The running total starts at zero. Increases add, decreases subtract, and a
 * total draws from zero to the running total. Values are HTML over the SVG, so
 * a dense chart never shrinks numbers. Static mode is one image; interactive
 * mode adds one tab stop, arrow-key bar movement, a tooltip and a polite live
 * region.
 */
export class AngaWaterfallChart extends AngaElement {
  static override manifest = waterfallChartManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    label: { type: String },
    height: { type: Number },
    showConnectors: { type: Boolean, attribute: "show-connectors", reflect: true },
    showValues: { type: Boolean, attribute: "show-values", reflect: true },
    format: { type: String, reflect: true },
    currency: { type: String },
    locale: { type: String },
    interactive: { type: Boolean, reflect: true },
    emptyText: { type: String, attribute: "empty-text" },
    loading: { type: Boolean, reflect: true },
  };

  declare items: WaterfallItem[];
  declare label: string;
  declare height: number;
  declare showConnectors: boolean;
  declare showValues: boolean;
  declare format: string;
  declare currency: string;
  declare locale: string;
  declare interactive: boolean;
  declare emptyText: string;
  declare loading: boolean;

  private readonly helpId = nextId("anga-waterfall-help");
  private readonly summaryId = nextId("anga-waterfall-summary");

  private view: WaterfallGeometry | null = null;
  private activeIndex: number | null = null;
  private activeSource: "pointer" | "keyboard" = "keyboard";

  constructor() {
    super();
    this.items = [];
    this.label = "Waterfall";
    this.height = WATERFALL_DEFAULT_HEIGHT;
    this.showConnectors = true;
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

      .frame {
        grid-template-rows: var(--anga-chart-height, 320px) auto;
      }

      .y-axis {
        position: relative;
        display: block;
        block-size: 100%;
        padding: 0;
        overflow: visible;
        font-variant-numeric: tabular-nums;
        line-height: 1;
      }

      .y-axis--end {
        grid-column: 3;
      }

      .y-axis-sizer {
        display: block;
        block-size: 0;
        overflow: hidden;
        visibility: hidden;
        white-space: nowrap;
      }

      .y-axis-sizer > span {
        display: block;
      }

      .y-axis-label {
        position: absolute;
        inset-inline-end: 0;
        inline-size: max-content;
        transform: translateY(-50%);
        text-align: end;
        white-space: nowrap;
      }

      .y-axis--end .y-axis-label {
        inset-inline-end: auto;
        inset-inline-start: 0;
        text-align: start;
      }

      .plot {
        position: relative;
        touch-action: manipulation;
      }

      .svg {
        block-size: 100%;
      }

      .bar-focus {
        fill: none;
        stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        stroke-width: var(--anga-focus-ring-width, 2px);
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }

      .connector {
        stroke: var(--anga-chart-connector, var(--anga-color-fg-muted));
        stroke-width: 1;
        stroke-dasharray: 3 3;
        vector-effect: non-scaling-stroke;
        opacity: 0.7;
      }

      .baseline {
        stroke: var(
          --anga-chart-baseline,
          var(--anga-color-border-strong, var(--anga-color-fg-muted))
        );
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .bar {
        shape-rendering: crispEdges;
      }

      .bar[data-tone="gain"] {
        fill: var(--anga-chart-up, var(--anga-color-gain));
      }

      .bar[data-tone="danger"] {
        fill: var(--anga-chart-down, var(--anga-color-danger));
      }

      .bar[data-tone="accent"] {
        fill: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .values {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }

      .bar-value {
        position: absolute;
        transform: translate(-50%, -100%);
        max-inline-size: 12ch;
        overflow: hidden;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        font-variant-numeric: tabular-nums;
        line-height: 1.1;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .bar-value[data-below="true"] {
        transform: translate(-50%, 0);
      }

      .axis {
        position: relative;
        display: block;
        min-block-size: 1.35em;
        overflow: visible;
      }

      .axis-label {
        position: absolute;
        top: 0;
        max-inline-size: 10ch;
        transform: translateX(-50%);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .legend-item {
        cursor: default;
      }

      .legend-swatch {
        background: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .legend-swatch[data-tone="gain"] {
        background: var(--anga-chart-up, var(--anga-color-gain));
      }

      .legend-swatch[data-tone="danger"] {
        background: var(--anga-chart-down, var(--anga-color-danger));
      }

      .legend-swatch[data-tone="accent"] {
        background: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .summary {
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        line-height: 1.35;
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

      @media (forced-colors: active) {
        .bar {
          fill: CanvasText;
          stroke: Canvas;
          stroke-width: 1;
        }

        .connector,
        .baseline,
        .bar-focus {
          stroke: CanvasText;
        }

        .legend-swatch {
          forced-color-adjust: none;
        }
      }
    `,
  ];

  override updated(): void {
    if (!this.interactive) {
      this.activeIndex = null;
      this.activeSource = "keyboard";
    } else if (this.activeIndex !== null) {
      const count = this.view?.bars.length ?? 0;
      if (count === 0) {
        this.activeIndex = null;
        this.activeSource = "keyboard";
      } else {
        this.activeIndex = clamp(this.activeIndex, 0, count - 1);
      }
    }
    this.syncOverlay(false);
    this.restoreStatus();
  }

  override render() {
    const rtl = getDirection(this) === "rtl";
    const height = this.effectiveHeight;
    const geometry = waterfallGeometry(this.items, {
      width: WATERFALL_DEFAULT_WIDTH,
      height,
      rtl,
    });
    this.view = geometry;

    const empty = geometry.bars.length === 0;
    const state = this.loading ? "loading" : empty ? "empty" : "ready";
    const bodyHidden = state !== "ready";
    const emptyText = this.emptyText || "No data";
    const decimals = tickDecimals(geometry.ticks.map((tick) => tick.value));
    const summary = waterfallSummary(this.items, {
      title: this.label,
      formatValue: (value) => this.valueText(value),
      emptyText,
    });
    const table = waterfallTable(this.items, {
      caption: this.label,
      maxRows: WATERFALL_TABLE_MAX_ROWS,
      formatValue: (value) => this.valueText(value),
      emptyText,
    });

    const bars = geometry.bars.map(
      (bar) => svg`
        <rect
          part="bar"
          class="bar"
          data-type=${bar.type}
          data-tone=${bar.tone}
          data-item-id=${bar.id}
          x=${bar.x}
          y=${bar.y}
          width=${bar.width}
          height=${bar.height}
          aria-hidden="true"
        ></rect>
      `,
    );

    const connectors = geometry.connectors.map(
      (connector) => svg`
        <line
          part="connector"
          class="connector"
          x1=${connector.x1}
          y1=${connector.y}
          x2=${connector.x2}
          y2=${connector.y}
          aria-hidden="true"
        ></line>
      `,
    );

    const values = geometry.bars.map(
      (bar) => html`
        <span
          part="value"
          class="bar-value"
          data-below=${bar.valueBelow ? "true" : "false"}
          data-type=${bar.type}
          style=${styleMap({
            left: percentOf(bar.valueX, geometry.width),
            top: percentOf(bar.valueY, geometry.height),
          })}
          >${this.changeText(bar)}</span
        >
      `,
    );

    const labels = geometry.bars.map(
      (bar) => html`
        <span
          part="label"
          class="axis-label"
          style=${styleMap({ left: percentOf(bar.center.x, geometry.width) })}
          >${bar.label}</span
        >
      `,
    );

    return html`
      <div
        part="root"
        class="chart waterfall"
        dir=${rtl ? "rtl" : "ltr"}
        data-state=${state}
        aria-busy=${this.loading ? "true" : nothing}
      >
        <div class="frame" style=${styleMap({ "--anga-chart-height": `${height}px` })}>
          <div
            part="y-axis"
            class="y-axis ${rtl ? "y-axis--end" : ""}"
            aria-hidden="true"
            ?hidden=${bodyHidden || geometry.ticks.length === 0}
          >
            ${geometry.ticks.map(
              (tick) => html`
                <span
                  class="y-axis-label"
                  style=${styleMap({ top: percentOf(tick.y, geometry.height) })}
                  >${this.tickText(tick.value, decimals)}</span
                >
              `,
            )}
            <span class="y-axis-sizer" aria-hidden="true">
              ${geometry.ticks.map(
                (tick) => html`<span>${this.tickText(tick.value, decimals)}</span>`,
              )}
            </span>
          </div>
          <div
            part="plot"
            class="plot"
            role=${this.interactive ? "application" : nothing}
            tabindex=${this.interactive ? "0" : nothing}
            aria-label=${this.interactive ? `${this.label}. Interactive chart.` : nothing}
            aria-describedby=${this.interactive ? this.helpId : nothing}
            @keydown=${this.handleKeydown}
            @pointermove=${this.handlePointerMove}
            @pointerleave=${this.handlePointerLeave}
            @click=${this.handleClick}
            @focus=${this.handleFocus}
            @blur=${this.handleBlur}
          >
            <svg
              part="svg"
              class="svg"
              viewBox="0 0 ${geometry.width} ${geometry.height}"
              preserveAspectRatio="none"
              width="100%"
              height="100%"
              role=${this.interactive ? nothing : "img"}
              aria-label=${this.interactive ? nothing : this.label}
              aria-describedby=${this.interactive ? nothing : this.summaryId}
              aria-hidden=${this.interactive ? "true" : nothing}
              focusable="false"
            >
              <g
                part="connectors"
                ?hidden=${bodyHidden || !this.showConnectors || connectors.length === 0}
              >
                ${connectors}
              </g>
              <g part="bars" ?hidden=${bodyHidden}>${bars}</g>
              <line
                part="baseline"
                class="baseline"
                x1=${geometry.plot.x}
                y1=${geometry.baseline}
                x2=${geometry.plot.x + geometry.plot.width}
                y2=${geometry.baseline}
                ?hidden=${bodyHidden}
              ></line>
              <rect
                part="focus-ring"
                class="bar-focus"
                x="0"
                y="0"
                width="0"
                height="0"
                rx="1"
                hidden
              ></rect>
            </svg>
            <div class="values" aria-hidden="true" ?hidden=${bodyHidden || !this.showValues}>
              ${values}
            </div>
            <div
              part="tooltip"
              class="tooltip"
              aria-hidden="true"
              hidden
              @pointerdown=${this.stopEvent}
            ></div>
            <p part="empty" class="empty" ?hidden=${state !== "empty"}>${emptyText}</p>
            <p part="loading" class="loading" role="status" ?hidden=${state !== "loading"}>
              Loading
            </p>
          </div>
          <div part="axis" class="axis" ?hidden=${bodyHidden}>${labels}</div>
        </div>
        <div part="legend" class="legend" ?hidden=${bodyHidden}>
          <span part="legend-item" class="legend-item" data-tone="gain">
            <span
              part="legend-swatch"
              class="legend-swatch"
              data-tone="gain"
              aria-hidden="true"
            ></span>
            <span class="legend-name">Increase</span>
          </span>
          <span part="legend-item" class="legend-item" data-tone="danger">
            <span
              part="legend-swatch"
              class="legend-swatch"
              data-tone="danger"
              aria-hidden="true"
            ></span>
            <span class="legend-name">Decrease</span>
          </span>
          <span part="legend-item" class="legend-item" data-tone="accent">
            <span
              part="legend-swatch"
              class="legend-swatch"
              data-tone="accent"
              aria-hidden="true"
            ></span>
            <span class="legend-name">Total</span>
          </span>
        </div>
        <p part="summary" id=${this.summaryId} class="summary">${summary}</p>
        <p part="instructions" id=${this.helpId} class="visually-hidden">
          Use the arrow keys to move between bars. Home and End jump to the first and last bar.
          Press Enter or Space to announce the active bar. Press Escape to clear it.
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
                  ${row.map((cell, index) =>
                    index === 0 ? html`<th scope="row">${cell}</th>` : html`<td>${cell}</td>`,
                  )}
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private get effectiveHeight(): number {
    return Math.max(
      WATERFALL_MIN_HEIGHT,
      Math.round(finite(this.height, WATERFALL_DEFAULT_HEIGHT)),
    );
  }

  private get formatKind(): ChartFormat {
    return this.format === "percent" || this.format === "compact" || this.format === "currency"
      ? this.format
      : "number";
  }

  private valueText(value: number): string {
    if (!Number.isFinite(value)) return this.emptyText || "No data";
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

  private tickText(value: number, decimals: number): string {
    try {
      if (this.formatKind === "number") return formatTick(value, this.locale, decimals);
      return formatValue(value, {
        locale: this.locale || undefined,
        format: this.formatKind,
        currency: this.currency || undefined,
      });
    } catch {
      return String(value);
    }
  }

  private changeText(bar: WaterfallBarGeometry): string {
    if (bar.type === "total") return this.valueText(bar.value);
    const magnitude = this.valueText(Math.abs(bar.value));
    return bar.type === "decrease" ? `-${magnitude}` : `+${magnitude}`;
  }

  private get isBlocked(): boolean {
    return this.loading || (this.view?.bars.length ?? 0) === 0;
  }

  private readonly stopEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private barAtPointer(event: PointerEvent): number | null {
    const geometry = this.view;
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    if (!geometry || !plot) return null;
    const rect = plot.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    const x = ((event.clientX - rect.left) / rect.width) * geometry.width;

    for (let index = 0; index < geometry.bars.length; index += 1) {
      const bar = geometry.bars[index];
      if (!bar) continue;
      if (x >= bar.x && x <= bar.x + bar.width) return index;
    }
    return null;
  }

  private readonly handleFocus = (): void => {
    if (!this.interactive || this.isBlocked) return;
    this.activeSource = "keyboard";
    if (this.activeIndex === null) this.activeIndex = 0;
    this.syncOverlay(true);
  };

  private readonly handleBlur = (): void => {
    if (this.activeIndex === null) return;
    this.activeIndex = null;
    this.activeSource = "keyboard";
    this.syncOverlay(false);
    this.announce("");
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (!this.interactive || this.isBlocked || !this.view) return;
    const count = this.view.bars.length;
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

    const current = this.activeIndex ?? 0;
    this.activeSource = "keyboard";

    if (event.key === "Escape") {
      this.activeIndex = null;
      this.syncOverlay(false);
      this.announce("");
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      this.activeIndex = current;
      this.syncOverlay(true);
      this.emitSelect();
      return;
    }

    if (event.key === "Home") {
      this.activeIndex = 0;
      this.syncOverlay(true);
      return;
    }

    if (event.key === "End") {
      this.activeIndex = count - 1;
      this.syncOverlay(true);
      return;
    }

    const rtl = this.view.rtl;
    let direction = 0;
    if (event.key === "ArrowDown") direction = 1;
    else if (event.key === "ArrowUp") direction = -1;
    else if (event.key === "ArrowRight") direction = rtl ? -1 : 1;
    else if (event.key === "ArrowLeft") direction = rtl ? 1 : -1;
    if (direction === 0) return;

    this.activeIndex = clamp(current + direction, 0, count - 1);
    this.syncOverlay(true);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive || this.isBlocked || !this.view) return;
    const index = this.barAtPointer(event);
    if (index === null || index === this.activeIndex) return;
    this.activeIndex = index;
    this.activeSource = "pointer";
    this.syncOverlay(false);
  };

  private readonly handlePointerLeave = (): void => {
    if (this.activeSource !== "pointer" || this.activeIndex === null) return;
    this.activeIndex = null;
    this.syncOverlay(false);
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (!this.interactive || this.isBlocked || !this.view) return;
    const index = this.barAtPointer(event as PointerEvent);
    if (index === null) return;
    this.activeIndex = index;
    this.activeSource = "pointer";
    this.syncOverlay(false);
    this.emitSelect();
  };

  private syncOverlay(announce: boolean): void {
    const root = this.renderRoot;
    const focus = root.querySelector<SVGRectElement>('[part="focus-ring"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    if (!focus || !tooltip) return;

    const bar =
      this.view && this.activeIndex !== null ? (this.view.bars[this.activeIndex] ?? null) : null;
    if (!this.interactive || this.isBlocked || !this.view || !bar) {
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    focus.removeAttribute("hidden");
    focus.setAttribute("x", String(bar.x));
    focus.setAttribute("y", String(bar.y));
    focus.setAttribute("width", String(bar.width));
    focus.setAttribute("height", String(bar.height));
    tooltip.replaceChildren(this.tooltipContent(bar));
    tooltip.hidden = false;
    this.positionTooltip(tooltip, bar);

    if (announce) this.announceBar(bar);
  }

  private positionTooltip(tooltip: HTMLElement, bar: WaterfallBarGeometry): void {
    const geometry = this.view;
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    if (!geometry || !plot) return;
    const rect = plot.getBoundingClientRect();
    const scaleX = rect.width > 0 ? rect.width / geometry.width : 1;
    const scaleY = rect.height > 0 ? rect.height / geometry.height : 1;
    const position = clampTooltip(
      bar.center.x * scaleX,
      bar.center.y * scaleY,
      {
        x: 0,
        y: 0,
        width: tooltip.offsetWidth || 180,
        height: tooltip.offsetHeight || 64,
      },
      {
        x: 0,
        y: 0,
        width: rect.width > 0 ? rect.width : geometry.width,
        height: rect.height > 0 ? rect.height : geometry.height,
      },
      8,
    );
    tooltip.style.left = `${position.x}px`;
    tooltip.style.top = `${position.y}px`;
  }

  private tooltipContent(bar: WaterfallBarGeometry): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const title = doc.createElement("div");
    title.className = "tooltip-title";
    title.textContent = bar.label;
    fragment.append(title);

    const rows: Array<[string, string]> = [
      [
        "Type",
        bar.type === "increase" ? "Increase" : bar.type === "decrease" ? "Decrease" : "Total",
      ],
      [bar.type === "total" ? "Total" : "Change", this.changeText(bar)],
      ["Running total", this.valueText(bar.end)],
    ];
    for (const [name, value] of rows) {
      const row = doc.createElement("div");
      row.className = "tooltip-row";
      const label = doc.createElement("span");
      label.textContent = name;
      const text = doc.createElement("span");
      text.className = "tooltip-value";
      text.textContent = value;
      row.append(label, text);
      fragment.append(row);
    }
    return fragment;
  }

  private announceBar(bar: WaterfallBarGeometry): void {
    const count = this.view?.bars.length ?? 0;
    const type =
      bar.type === "increase" ? "Increase" : bar.type === "decrease" ? "Decrease" : "Total";
    this.announce(
      `${bar.label}. ${type}. ${this.changeText(bar)}. ` +
        `Running total ${this.valueText(bar.end)}. Bar ${bar.index + 1} of ${count}.`,
    );
  }

  private restoreStatus(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (!status || status.textContent || !this.interactive) return;
    if (this.activeSource !== "keyboard" || this.activeIndex === null) return;
    const bar = this.view?.bars[this.activeIndex];
    if (bar) this.announceBar(bar);
  }

  private emitSelect(): void {
    const geometry = this.view;
    const bar = this.activeIndex === null ? null : geometry?.bars[this.activeIndex];
    if (!bar) return;
    this.emit<WaterfallBarSelectDetail>("bar-select", {
      id: bar.id,
      label: bar.label,
      value: bar.value,
      type: bar.type,
      start: bar.start,
      end: bar.end,
      index: bar.index,
    });
  }

  private announce(message: string): void {
    const live = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (live) live.textContent = message;
  }
}

defineElement("anga-waterfall-chart", AngaWaterfallChart);
