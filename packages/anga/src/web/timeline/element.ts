import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { timelineManifest } from "./manifest.ts";

export type TimelineStatus = "default" | "success" | "warning" | "danger";

/** One event in the timeline. */
export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  status?: TimelineStatus;
}

function isItem(value: unknown): value is TimelineItem {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as TimelineItem).id === "string" &&
    typeof (value as TimelineItem).title === "string"
  );
}

function statusOf(item: TimelineItem): TimelineStatus {
  switch (item.status) {
    case "success":
    case "warning":
    case "danger":
      return item.status;
    default:
      return "default";
  }
}

/**
 * An activity timeline.
 *
 * Each event is a list item with a status marker, an optional `<time>` and a
 * connecting line. The last item keeps the line node but hides it with CSS.
 */
export class AngaTimeline extends AngaElement {
  static override manifest = timelineManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    label: { type: String },
    dense: { type: Boolean, reflect: true },
  };

  declare items: TimelineItem[];
  declare label: string;
  declare dense: boolean;

  constructor() {
    super();
    this.items = [];
    this.label = "Timeline";
    this.dense = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: block;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: 0;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .item {
        position: relative;
        display: grid;
        grid-template-columns: var(--anga-timeline-marker-size, 1rem) minmax(0, 1fr);
        gap: var(--anga-space-3, 0.75rem);
        padding-block-end: var(--anga-space-5, 1.25rem);
      }

      .marker {
        position: relative;
        z-index: var(--anga-z-raised, 1);
        display: block;
        inline-size: var(--anga-timeline-marker-size, 1rem);
        block-size: var(--anga-timeline-marker-size, 1rem);
        margin-block-start: 0.125rem;
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-bg, #fff);
      }

      .marker[data-status="success"] {
        border-color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
        background: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      .marker[data-status="warning"] {
        border-color: var(--anga-color-pending, oklch(0.55 0.137 76.3));
        background: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      .marker[data-status="danger"] {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        background: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .line {
        position: absolute;
        inset-block-start: calc(var(--anga-timeline-marker-size, 1rem) + 0.25rem);
        inset-block-end: 0;
        inset-inline-start: calc(var(--anga-timeline-marker-size, 1rem) / 2);
        z-index: var(--anga-z-base, 0);
        inline-size: var(--anga-border-width, 1px);
        background: var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .item[data-last] .line {
        display: none;
      }

      .content {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      .heading {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
      }

      .title {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        line-height: 1.35;
      }

      .time {
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .empty {
        margin: 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([dense]) .item {
        gap: var(--anga-space-2, 0.5rem);
        padding-block-end: var(--anga-space-3, 0.75rem);
      }

      :host([dense]) .title,
      :host([dense]) .description {
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      @media (forced-colors: active) {
        .marker {
          border: 1px solid CanvasText;
        }

        .line {
          background: CanvasText;
        }
      }
    `,
  ];

  private get entries(): TimelineItem[] {
    return Array.isArray(this.items) ? this.items.filter(isItem) : [];
  }

  override render() {
    const items = this.entries;

    return html`
      <div class="root" part="root">
        <ol class="list" part="list" aria-label=${this.label || nothing}>
          ${items.map(
            (item, index) => html`
              <li
                class="item"
                part="item"
                data-status=${statusOf(item)}
                data-last=${index === items.length - 1 ? "" : nothing}
              >
                <span
                  class="marker"
                  part="marker"
                  data-status=${statusOf(item)}
                  aria-hidden="true"
                ></span>
                <span class="line" part="line" aria-hidden="true"></span>
                <div class="content" part="content">
                  <div class="heading">
                    <span class="title" part="title">${item.title}</span>
                    <time class="time" part="time" ?hidden=${!item.time}> ${item.time ?? ""} </time>
                  </div>
                  <span class="description" part="description" ?hidden=${!item.description}>
                    ${item.description ?? ""}
                  </span>
                </div>
              </li>
            `,
          )}
          <li class="empty" part="empty" ?hidden=${items.length > 0}>No events</li>
        </ol>
      </div>
    `;
  }
}

defineElement("anga-timeline", AngaTimeline);
