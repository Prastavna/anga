import { css } from "lit";

/**
 * Shared chart styles.
 *
 * Every colour reads an `--anga-chart-*` override with a fallback to the palette
 * token. The fallback resolves inside the shadow root, so a subtree palette
 * still applies. Geometry tokens default without referencing a palette colour.
 */
export const chartStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
  }

  .chart {
    display: flex;
    flex-direction: column;
    gap: var(--anga-space-2, 0.5rem);
    color: var(--anga-chart-axis, var(--anga-color-fg-muted, oklch(0.475 0.048 265.2)));
    font-size: var(--anga-font-size-xs, 0.75rem);
    min-inline-size: 0;
  }

  .frame {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: var(--anga-chart-height, 160px) auto;
    column-gap: var(--anga-space-2, 0.5rem);
    row-gap: var(--anga-space-1, 0.25rem);
    min-inline-size: 0;
  }

  .plot {
    position: relative;
    grid-column: 2;
    min-inline-size: 0;
    block-size: 100%;
    touch-action: pan-y;
  }

  .plot:focus-visible {
    outline: var(--anga-focus-ring-width, 2px) solid
      var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
    outline-offset: var(--anga-focus-ring-offset, 2px);
  }

  .svg {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    overflow: visible;
    border-radius: var(--anga-radius-sm, 0);
    background: var(--anga-chart-bg, var(--anga-color-bg, oklch(1 0 0)));
  }

  .y-axis {
    grid-column: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-end;
    padding-block: 0;
    color: var(--anga-chart-axis, var(--anga-color-fg-muted, oklch(0.475 0.048 265.2)));
    font-variant-numeric: tabular-nums;
    line-height: 1;
    white-space: nowrap;
    pointer-events: none;
  }

  .y-axis--right {
    grid-column: 1;
    align-items: flex-start;
  }

  .axis {
    grid-column: 2;
    display: flex;
    justify-content: space-between;
    gap: var(--anga-space-2, 0.5rem);
    color: var(--anga-chart-axis, var(--anga-color-fg-muted, oklch(0.475 0.048 265.2)));
    line-height: 1.2;
  }

  .axis span {
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .grid line {
    stroke: var(--anga-chart-grid, var(--anga-color-border, oklch(0.891 0.016 266.3)));
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  .line {
    fill: none;
    stroke: var(--anga-chart-color, var(--anga-chart-series-1, var(--anga-color-accent)));
    stroke-width: var(--anga-chart-line-width, 2px);
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .line[data-tone="gain"] {
    stroke: var(--anga-chart-color, var(--anga-color-gain));
  }

  .line[data-tone="danger"] {
    stroke: var(--anga-chart-color, var(--anga-color-danger));
  }

  .line[data-tone="muted"] {
    stroke: var(--anga-chart-color, var(--anga-color-fg-muted));
  }

  .line[data-dashed="true"] {
    stroke-dasharray: 5 4;
  }

  .area {
    fill: var(--anga-chart-color, var(--anga-chart-series-1, var(--anga-color-accent)));
    fill-opacity: var(--anga-chart-area-opacity, 0.18);
    stroke: none;
  }

  .bar {
    fill: var(--anga-chart-color, var(--anga-chart-series-1, var(--anga-color-accent)));
    shape-rendering: crispEdges;
  }

  .bar[data-tone="gain"] {
    fill: var(--anga-chart-color, var(--anga-color-gain));
  }

  .bar[data-tone="danger"] {
    fill: var(--anga-chart-color, var(--anga-color-danger));
  }

  .bar[data-tone="muted"] {
    fill: var(--anga-chart-color, var(--anga-color-fg-muted));
  }

  .points {
    fill: var(--anga-chart-point, var(--anga-chart-series-1, var(--anga-color-accent)));
  }

  .point {
    fill: var(--anga-chart-point, var(--anga-chart-series-1, var(--anga-color-accent)));
    stroke: var(--anga-chart-point-stroke, var(--anga-color-bg));
    stroke-width: 1;
  }

  .focus-ring {
    fill: none;
    stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
    stroke-width: var(--anga-focus-ring-width, 2px);
    vector-effect: non-scaling-stroke;
  }

  .crosshair {
    stroke: var(--anga-chart-crosshair, var(--anga-color-border-strong));
    stroke-width: 1;
    stroke-dasharray: 3 3;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }

  .midline {
    stroke: var(--anga-chart-spread, var(--anga-color-fg-muted));
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  .bid {
    fill: var(--anga-chart-bid, var(--anga-color-gain));
    stroke: var(--anga-chart-bid, var(--anga-color-gain));
  }

  .ask {
    fill: var(--anga-chart-ask, var(--anga-color-danger));
    stroke: var(--anga-chart-ask, var(--anga-color-danger));
  }

  .bid-area {
    fill: var(--anga-chart-bid-fill, var(--anga-chart-bid, var(--anga-color-gain)));
    fill-opacity: var(--anga-chart-area-opacity, 0.18);
    stroke: none;
  }

  .ask-area {
    fill: var(--anga-chart-ask-fill, var(--anga-chart-ask, var(--anga-color-danger)));
    fill-opacity: var(--anga-chart-area-opacity, 0.18);
    stroke: none;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--anga-space-2, 0.5rem);
    min-inline-size: 0;
  }

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: var(--anga-space-1, 0.25rem);
    margin: 0;
    padding: var(--anga-space-1, 0.25rem) var(--anga-space-2, 0.5rem);
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    border-radius: var(--anga-radius-sm, 0);
  }

  .legend-item[aria-pressed="false"] {
    opacity: 0.45;
    text-decoration: line-through;
  }

  .legend-swatch {
    display: inline-block;
    inline-size: 0.75rem;
    block-size: 0.75rem;
    background: var(--anga-chart-color, var(--anga-chart-series-1, var(--anga-color-accent)));
    border-radius: var(--anga-radius-sm, 0);
  }

  .legend-value {
    color: var(--anga-chart-axis, var(--anga-color-fg-muted));
    font-variant-numeric: tabular-nums;
  }

  .tooltip {
    position: absolute;
    z-index: var(--anga-z-raised, 1);
    max-inline-size: min(16rem, 100%);
    padding: var(--anga-space-1, 0.25rem) var(--anga-space-2, 0.5rem);
    border: 1px solid var(--anga-chart-tooltip-border, transparent);
    border-radius: var(--anga-radius-sm, 0);
    background: var(--anga-chart-tooltip-bg, var(--anga-color-fg));
    color: var(--anga-chart-tooltip-fg, var(--anga-color-bg));
    font-size: var(--anga-font-size-xs, 0.75rem);
    line-height: 1.35;
    pointer-events: none;
    box-shadow: var(--anga-shadow-popover, 0 4px 12px rgb(0 0 0 / 0.18));
  }

  .tooltip-title {
    font-weight: 600;
  }

  .tooltip-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--anga-space-2, 0.5rem);
  }

  .tooltip-value {
    font-variant-numeric: tabular-nums;
  }

  .empty,
  .loading,
  .error {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: var(--anga-space-4, 1rem);
    color: var(--anga-chart-axis, var(--anga-color-fg-muted));
    text-align: center;
  }

  .empty {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .error {
    color: var(--anga-color-danger);
  }

  .state {
    display: block;
  }

  [hidden] {
    display: none !important;
  }

  .table {
    /* The table is wrapped in .visually-hidden from baseStyles. */
    border-collapse: collapse;
  }

  @media (forced-colors: active) {
    .line,
    .bid,
    .ask,
    .crosshair,
    .midline {
      stroke: CanvasText;
    }

    .bar,
    .area,
    .point,
    .points,
    .bid-area,
    .ask-area {
      fill: CanvasText;
      stroke: Canvas;
      stroke-width: 1;
    }

    .grid line {
      stroke: GrayText;
    }

    .tooltip {
      background: Canvas;
      color: CanvasText;
      border: 1px solid CanvasText;
    }

    .legend-swatch {
      forced-color-adjust: none;
    }
  }
`;
