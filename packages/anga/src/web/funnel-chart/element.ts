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
  formatValue,
  type ChartFormat,
} from "../chart/core/index.ts";
import {
  FUNNEL_DEFAULT_HEIGHT,
  FUNNEL_DEFAULT_WIDTH,
  FUNNEL_MIN_HEIGHT,
  FUNNEL_TABLE_MAX_ROWS,
  funnelGeometry,
  funnelSummary,
  funnelTable,
  type FunnelGeometry,
  type FunnelStage,
  type FunnelStageGeometry,
} from "../chart/core/funnel.ts";
import { funnelChartManifest } from "./manifest.ts";

/** Public input stage shape, re-exported so consumers need one import. */
export type FunnelChartStage = FunnelStage;

export interface FunnelStageSelectDetail {
  id: string;
  label: string;
  value: number;
  index: number;
  share: number;
  conversion: number;
}

function finite(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function percentOf(value: number, total: number): string {
  if (!(total > 0)) return "0%";
  const ratio = Math.max(0, Math.min(1, value / total));
  return `${Math.round(ratio * 10000) / 100}%`;
}

/**
 * A native SVG funnel chart.
 *
 * Stages keep author order. Each stage is a trapezoid whose leading edge is
 * proportional to the first stage. Labels and conversions are HTML over the
 * SVG, so a narrow stage never shrinks text below a readable size. Static mode
 * is one image; interactive mode adds one tab stop, arrow-key stage movement,
 * a tooltip and a polite live region.
 */
export class AngaFunnelChart extends AngaElement {
  static override manifest = funnelChartManifest;

  static override properties = {
    stages: { type: Array, attribute: false },
    label: { type: String },
    height: { type: Number },
    orientation: { type: String, reflect: true },
    showConversion: { type: Boolean, attribute: "show-conversion", reflect: true },
    showValues: { type: Boolean, attribute: "show-values", reflect: true },
    format: { type: String, reflect: true },
    currency: { type: String },
    locale: { type: String },
    interactive: { type: Boolean, reflect: true },
    emptyText: { type: String, attribute: "empty-text" },
    loading: { type: Boolean, reflect: true },
  };

  declare stages: FunnelStage[];
  declare label: string;
  declare height: number;
  declare orientation: string;
  declare showConversion: boolean;
  declare showValues: boolean;
  declare format: string;
  declare currency: string;
  declare locale: string;
  declare interactive: boolean;
  declare emptyText: string;
  declare loading: boolean;

  private readonly helpId = nextId("anga-funnel-help");
  private readonly summaryId = nextId("anga-funnel-summary");

  private view: FunnelGeometry | null = null;
  private activeIndex: number | null = null;
  private activeSource: "pointer" | "keyboard" = "keyboard";

  constructor() {
    super();
    this.stages = [];
    this.label = "Funnel";
    this.height = FUNNEL_DEFAULT_HEIGHT;
    this.orientation = "vertical";
    this.showConversion = true;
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

      .plot {
        position: relative;
        block-size: var(--anga-chart-height, 320px);
        touch-action: manipulation;
      }

      .svg {
        block-size: 100%;
      }

      .bar,
      .legend-swatch {
        --anga-funnel-tone: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .bar[data-tone="series-2"],
      .legend-swatch[data-tone="series-2"] {
        --anga-funnel-tone: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .bar[data-tone="series-3"],
      .legend-swatch[data-tone="series-3"] {
        --anga-funnel-tone: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .bar[data-tone="series-4"],
      .legend-swatch[data-tone="series-4"] {
        --anga-funnel-tone: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .bar[data-tone="series-5"],
      .legend-swatch[data-tone="series-5"] {
        --anga-funnel-tone: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .bar[data-tone="series-6"],
      .legend-swatch[data-tone="series-6"] {
        --anga-funnel-tone: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .bar[data-tone="gain"],
      .legend-swatch[data-tone="gain"] {
        --anga-funnel-tone: var(--anga-color-gain);
      }

      .bar[data-tone="danger"],
      .legend-swatch[data-tone="danger"] {
        --anga-funnel-tone: var(--anga-color-danger);
      }

      .bar[data-tone="muted"],
      .legend-swatch[data-tone="muted"] {
        --anga-funnel-tone: var(--anga-color-fg-muted);
      }

      .bar[data-tone="pending"],
      .legend-swatch[data-tone="pending"] {
        --anga-funnel-tone: var(--anga-color-pending);
      }

      .bar[data-tone="carbon"],
      .legend-swatch[data-tone="carbon"] {
        --anga-funnel-tone: var(--anga-color-carbon);
      }

      .bar[data-tone="accent"],
      .legend-swatch[data-tone="accent"] {
        --anga-funnel-tone: var(--anga-color-accent);
      }

      .bar {
        fill: var(--anga-chart-color, var(--anga-funnel-tone));
        stroke: var(--anga-chart-slice-stroke, var(--anga-color-bg));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .stage-focus {
        fill: none;
        stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        stroke-width: var(--anga-focus-ring-width, 2px);
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }

      .stage-labels {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }

      .stage-label-box {
        position: absolute;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 1px 4px;
        color: var(--anga-chart-label-fg, var(--anga-color-bg));
        line-height: 1.15;
        text-align: center;
        text-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
      }

      .stage-label {
        max-inline-size: 100%;
        overflow: hidden;
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .stage-value {
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .conversion {
        font-size: max(9px, calc(var(--anga-font-size-xs, 0.75rem) * 0.85));
        font-variant-numeric: tabular-nums;
        opacity: 0.9;
        white-space: nowrap;
      }

      .legend-item {
        cursor: default;
      }

      .legend-swatch {
        background: var(--anga-chart-color, var(--anga-funnel-tone));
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
        }

        .stage-label-box {
          color: Canvas;
          text-shadow: none;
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
      const count = this.view?.stages.length ?? 0;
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
    const orientation = this.orientation === "horizontal" ? "horizontal" : "vertical";
    const height = this.effectiveHeight;
    const geometry = funnelGeometry(this.stages, {
      width: FUNNEL_DEFAULT_WIDTH,
      height,
      orientation,
      rtl,
    });
    this.view = geometry;

    const empty = geometry.stages.length === 0;
    const state = this.loading ? "loading" : empty ? "empty" : "ready";
    const bodyHidden = state !== "ready";
    const emptyText = this.emptyText || "No data";
    const summary = funnelSummary(this.stages, {
      title: this.label,
      formatValue: (value) => this.valueText(value),
      formatPercent: (ratio) => this.percentText(ratio),
      emptyText,
    });
    const table = funnelTable(this.stages, {
      caption: this.label,
      maxRows: FUNNEL_TABLE_MAX_ROWS,
      formatValue: (value) => this.valueText(value),
      formatPercent: (ratio) => this.percentText(ratio),
      emptyText,
    });

    const bars = geometry.stages.map(
      (stage) => svg`
        <path
          part="bar"
          class="bar"
          data-tone=${stage.tone}
          data-stage-id=${stage.id}
          style=${styleMap(stage.color ? { "--anga-chart-color": stage.color } : {})}
          d=${stage.path}
          aria-hidden="true"
        ></path>
      `,
    );

    const labels = geometry.stages.map(
      (stage) => html`
        <div
          class="stage-label-box"
          style=${styleMap({
            left: percentOf(stage.band.x, geometry.width),
            top: percentOf(stage.band.y, geometry.height),
            width: percentOf(stage.band.width, geometry.width),
            height: percentOf(stage.band.height, geometry.height),
          })}
        >
          <span part="label" class="stage-label">${stage.label}</span>
          <span part="value" class="stage-value" ?hidden=${!this.showValues}>
            ${this.valueText(stage.value)}
          </span>
          ${
            this.showConversion && stage.index > 0
              ? html`
                  <span part="connector" class="conversion"
                    >${this.percentText(stage.conversion)} previous</span
                  >
                  <span part="connector" class="conversion"
                    >${this.percentText(stage.share)} first</span
                  >
                `
              : nothing
          }
        </div>
      `,
    );

    const legend = geometry.stages.map(
      (stage) => html`
        <span part="legend-item" class="legend-item" data-stage-id=${stage.id}>
          <span
            part="legend-swatch"
            class="legend-swatch"
            data-tone=${stage.tone}
            style=${styleMap(stage.color ? { "--anga-chart-color": stage.color } : {})}
            aria-hidden="true"
          ></span>
          <span class="legend-name">${stage.label}</span>
          <span class="legend-value">${this.valueText(stage.value)}</span>
        </span>
      `,
    );

    return html`
      <div
        part="root"
        class="chart funnel"
        dir=${rtl ? "rtl" : "ltr"}
        data-state=${state}
        data-orientation=${orientation}
        aria-busy=${this.loading ? "true" : nothing}
      >
        <div
          part="plot"
          class="plot"
          style=${styleMap({ "--anga-chart-height": `${height}px` })}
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
            <g part="bars" class="bars" ?hidden=${bodyHidden}>${bars}</g>
            <path part="focus-ring" class="stage-focus" d="" hidden></path>
          </svg>
          <div class="stage-labels" aria-hidden="true" ?hidden=${bodyHidden}>${labels}</div>
          <div
            part="tooltip"
            class="tooltip"
            aria-hidden="true"
            hidden
            @pointerdown=${this.stopEvent}
          ></div>
          <p part="empty" class="empty" ?hidden=${state !== "empty"}>${emptyText}</p>
          <p part="loading" class="loading" role="status" ?hidden=${state !== "loading"}>Loading</p>
        </div>
        <div part="legend" class="legend" ?hidden=${bodyHidden}>${legend}</div>
        <p part="summary" id=${this.summaryId} class="summary">${summary}</p>
        <p part="instructions" id=${this.helpId} class="visually-hidden">
          Use the arrow keys to move between stages. Home and End jump to the first and last stage.
          Press Enter or Space to announce the active stage. Press Escape to clear it.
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
    return Math.max(FUNNEL_MIN_HEIGHT, Math.round(finite(this.height, FUNNEL_DEFAULT_HEIGHT)));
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

  private percentText(ratio: number): string {
    if (!Number.isFinite(ratio)) return "0%";
    try {
      return formatValue(ratio, {
        locale: this.locale || undefined,
        format: "percent",
        maximumFractionDigits: 1,
      });
    } catch {
      return `${Math.round(ratio * 1000) / 10}%`;
    }
  }

  private get isBlocked(): boolean {
    return this.loading || (this.view?.stages.length ?? 0) === 0;
  }

  private readonly stopEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private stageAtPointer(event: PointerEvent): number | null {
    const geometry = this.view;
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    if (!geometry || !plot) return null;
    const rect = plot.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    const x = ((event.clientX - rect.left) / rect.width) * geometry.width;
    const y = ((event.clientY - rect.top) / rect.height) * geometry.height;

    for (let index = 0; index < geometry.stages.length; index += 1) {
      const band = geometry.stages[index]?.band;
      if (!band) continue;
      const inside =
        geometry.orientation === "vertical"
          ? y >= band.y && y <= band.y + band.height
          : x >= band.x && x <= band.x + band.width;
      if (inside) return index;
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
    const count = this.view.stages.length;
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
    const index = this.stageAtPointer(event);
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
    const index = this.stageAtPointer(event as PointerEvent);
    if (index === null) return;
    this.activeIndex = index;
    this.activeSource = "pointer";
    this.syncOverlay(false);
    this.emitSelect();
  };

  private syncOverlay(announce: boolean): void {
    const root = this.renderRoot;
    const focus = root.querySelector<SVGPathElement>('[part="focus-ring"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    if (!focus || !tooltip) return;

    const stage =
      this.view && this.activeIndex !== null ? (this.view.stages[this.activeIndex] ?? null) : null;
    if (!this.interactive || this.isBlocked || !this.view || !stage) {
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    focus.removeAttribute("hidden");
    focus.setAttribute("d", stage.path);
    tooltip.replaceChildren(this.tooltipContent(stage));
    tooltip.hidden = false;
    this.positionTooltip(tooltip, stage);

    if (announce) this.announceStage(stage);
  }

  private positionTooltip(tooltip: HTMLElement, stage: FunnelStageGeometry): void {
    const geometry = this.view;
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    if (!geometry || !plot) return;
    const rect = plot.getBoundingClientRect();
    const scaleX = rect.width > 0 ? rect.width / geometry.width : 1;
    const scaleY = rect.height > 0 ? rect.height / geometry.height : 1;
    const position = clampTooltip(
      stage.center.x * scaleX,
      stage.center.y * scaleY,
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

  private tooltipContent(stage: FunnelStageGeometry): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const title = doc.createElement("div");
    title.className = "tooltip-title";
    title.textContent = stage.label;
    fragment.append(title);

    const rows: Array<[string, string]> = [
      ["Value", this.valueText(stage.value)],
      ["Share of first", this.percentText(stage.share)],
      ["From previous", this.percentText(stage.conversion)],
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

  private announceStage(stage: FunnelStageGeometry): void {
    const count = this.view?.stages.length ?? 0;
    const parts = [
      stage.label,
      this.valueText(stage.value),
      `${this.percentText(stage.share)} of the first stage`,
    ];
    if (stage.index > 0) {
      parts.push(`${this.percentText(stage.conversion)} of the previous stage`);
    }
    parts.push(`Stage ${stage.index + 1} of ${count}.`);
    this.announce(parts.join(". "));
  }

  private restoreStatus(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (!status || status.textContent || !this.interactive) return;
    if (this.activeSource !== "keyboard" || this.activeIndex === null) return;
    const stage = this.view?.stages[this.activeIndex];
    if (stage) this.announceStage(stage);
  }

  private emitSelect(): void {
    const geometry = this.view;
    const stage = this.activeIndex === null ? null : geometry?.stages[this.activeIndex];
    if (!stage) return;
    this.emit<FunnelStageSelectDetail>("stage-select", {
      id: stage.id,
      label: stage.label,
      value: stage.value,
      index: stage.index,
      share: stage.share,
      conversion: stage.conversion,
    });
  }

  private announce(message: string): void {
    const live = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (live) live.textContent = message;
  }
}

defineElement("anga-funnel-chart", AngaFunnelChart);
