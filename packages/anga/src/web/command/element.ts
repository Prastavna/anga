import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { commandManifest } from "./manifest.ts";

export interface CommandItem {
  value: string;
  label: string;
  description?: string;
  group?: string;
  keywords?: string[];
  disabled?: boolean;
}

interface CommandGroup {
  name: string;
  labelId: string;
  entries: Array<{ item: CommandItem; index: number }>;
}

/**
 * A filterable command list.
 *
 * The search input is a combobox and keeps focus. The listbox and its options
 * live in the same shadow root so `aria-activedescendant` resolves.
 */
export class AngaCommand extends AngaElement {
  static override manifest = commandManifest;

  static override properties = {
    label: { type: String },
    placeholder: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
    items: { type: Array, attribute: false },
    value: { type: String },
    loop: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
  };

  declare label: string;
  declare placeholder: string;
  declare emptyText: string;
  declare items: CommandItem[];
  declare value: string;
  declare loop: boolean;
  declare disabled: boolean;

  private query = "";
  private activeIndex = -1;
  private scrollPending = false;
  private readonly ids: { input: string; list: string };

  constructor() {
    super();
    const id = nextId("anga-command");
    this.ids = { input: `${id}-input`, list: `${id}-list` };
    this.label = "Command";
    this.placeholder = "Search";
    this.emptyText = "No results";
    this.items = [];
    this.value = "";
    this.loop = true;
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px rgb(0 0 0 / 0.24));
      }

      .search {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        min-block-size: var(--anga-control-height, 2.25rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .search:focus-within {
        border-block-end-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .search-icon {
        display: inline-flex;
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      input {
        flex: 1;
        min-inline-size: 0;
        inline-size: 100%;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        outline: none;
      }

      input::placeholder {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 1;
      }

      input:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .list {
        display: block;
        max-block-size: var(--anga-listbox-max-height, 18rem);
        padding: var(--anga-space-1, 0.25rem);
        overflow: auto;
      }

      .group {
        display: block;
      }

      .group-label {
        padding: var(--anga-space-1, 0.25rem) var(--anga-space-2, 0.5rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 600;
      }

      .item {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-2, 0.5rem);
        padding: 0.4rem 0.5rem;
        border-radius: var(--anga-radius-sm, 0);
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        cursor: pointer;
        user-select: none;
      }

      .item[data-active="true"] {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .item[aria-selected="true"] {
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        font-weight: 600;
      }

      .item[aria-disabled="true"] {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .item-text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.1rem;
        min-inline-size: 0;
      }

      .item-description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 400;
      }

      .item-check {
        flex: none;
        margin-inline-start: auto;
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .empty {
        padding: var(--anga-space-3, 0.75rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }
    `,
  ];

  private get options(): CommandItem[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  private get filtered(): CommandItem[] {
    const query = this.query.trim().toLocaleLowerCase();
    if (!query) return this.options;
    return this.options.filter((item) => {
      const keywords = Array.isArray(item.keywords) ? item.keywords : [];
      const haystack = [item.label, item.description ?? "", ...keywords]
        .join(" ")
        .toLocaleLowerCase();
      return haystack.includes(query);
    });
  }

  private firstEnabled(): number {
    return this.filtered.findIndex((item) => !item.disabled);
  }

  private lastEnabled(): number {
    const items = this.filtered;
    for (let index = items.length - 1; index >= 0; index -= 1) {
      if (!items[index]?.disabled) return index;
    }
    return -1;
  }

  private enabledIndexes(): number[] {
    return this.filtered
      .map((item, index) => (item.disabled ? -1 : index))
      .filter((index) => index >= 0);
  }

  private optionId(index: number): string {
    return `${this.ids.list}-option-${index}`;
  }

  private setActive(index: number): void {
    if (this.activeIndex === index) return;
    this.activeIndex = index;
    this.scrollPending = true;
    this.requestUpdate();
  }

  private moveActive(delta: 1 | -1): void {
    const enabled = this.enabledIndexes();
    if (enabled.length === 0) return;
    const position = enabled.indexOf(this.activeIndex);
    if (position < 0) {
      this.setActive(delta > 0 ? enabled[0]! : enabled[enabled.length - 1]!);
      return;
    }
    let next = position + delta;
    if (next < 0 || next >= enabled.length) {
      if (!this.loop) return;
      next = (next + enabled.length) % enabled.length;
    }
    this.setActive(enabled[next]!);
  }

  private select(index: number): void {
    if (this.disabled) return;
    const item = this.filtered[index];
    if (!item || item.disabled) return;
    this.activeIndex = index;
    this.value = item.value;
    this.requestUpdate();
    this.emit("select", { value: item.value });
  }

  private onInput = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    this.query = input.value;
    this.activeIndex = this.firstEnabled();
    this.scrollPending = this.activeIndex >= 0;
    this.requestUpdate();
    this.emit("change", { query: this.query });
  };

  private onNativeChange = (event: Event): void => {
    event.stopPropagation();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        this.moveActive(1);
        return;
      case "ArrowUp":
        event.preventDefault();
        this.moveActive(-1);
        return;
      case "Home":
        event.preventDefault();
        if (this.filtered.length > 0) this.setActive(this.firstEnabled());
        return;
      case "End":
        event.preventDefault();
        if (this.filtered.length > 0) this.setActive(this.lastEnabled());
        return;
      case "Enter": {
        if (this.activeIndex < 0) return;
        event.preventDefault();
        this.select(this.activeIndex);
        return;
      }
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        this.emit("close");
        return;
      default:
    }
  };

  private onListPointerDown = (event: MouseEvent): void => {
    const path = event.composedPath();
    if (path.some((node) => node instanceof HTMLElement && node.classList.contains("item"))) {
      event.preventDefault();
    }
  };

  private groups(items: CommandItem[]): CommandGroup[] {
    const map = new Map<string, CommandGroup>();
    items.forEach((item, index) => {
      const name = item.group ?? "";
      const existing = map.get(name);
      if (existing) existing.entries.push({ item, index });
      else {
        map.set(name, {
          name,
          labelId: `${this.ids.list}-group-${map.size}`,
          entries: [{ item, index }],
        });
      }
    });
    return Array.from(map.values());
  }

  protected override updated(): void {
    if (this.scrollPending) {
      this.scrollPending = false;
      if (this.activeIndex >= 0) {
        const active = this.renderRoot.querySelector<HTMLElement>(
          `[id="${this.optionId(this.activeIndex)}"]`,
        );
        active?.scrollIntoView?.({ block: "nearest" });
      }
    }

    const length = this.filtered.length;
    if (this.activeIndex >= length) {
      this.activeIndex = this.firstEnabled();
      this.requestUpdate();
    }
  }

  override render() {
    const filtered = this.filtered;
    const groups = this.groups(filtered);
    const activeId =
      this.activeIndex >= 0 && this.activeIndex < filtered.length
        ? this.optionId(this.activeIndex)
        : nothing;

    return html`
      <div class="root" part="root">
        <div class="search" part="search">
          <span class="search-icon" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" focusable="false">
              <circle cx="6" cy="6" r="4" stroke="currentColor" stroke-width="1.5" />
              <path
                d="m9.5 9.5 2.5 2.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </span>
          <input
            id=${this.ids.input}
            part="input"
            role="combobox"
            type="text"
            autocomplete="off"
            spellcheck="false"
            placeholder=${this.placeholder || nothing}
            .value=${this.query}
            ?disabled=${this.disabled}
            aria-label=${this.label || "Command"}
            aria-expanded="true"
            aria-controls=${this.ids.list}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-activedescendant=${activeId}
            @input=${this.onInput}
            @change=${this.onNativeChange}
            @keydown=${this.onKeydown}
          />
        </div>
        <div
          class="list"
          part="list"
          id=${this.ids.list}
          role="listbox"
          aria-label=${this.label || "Command"}
          aria-disabled=${this.disabled ? "true" : nothing}
          @pointerdown=${this.onListPointerDown}
        >
          ${
            groups.length === 0
              ? html`<div class="group" part="group" role="presentation" hidden>
                  <div class="group-label" part="group-label" role="presentation" hidden></div>
                  <div class="item" part="item" role="presentation" hidden></div>
                </div>`
              : groups.map(
                  (group) =>
                    html`<div
                      class="group"
                      part="group"
                      role=${group.name ? "group" : "presentation"}
                      aria-labelledby=${group.name ? group.labelId : nothing}
                    >
                      <div
                        class="group-label"
                        part="group-label"
                        id=${group.labelId}
                        role="presentation"
                        aria-hidden=${group.name ? nothing : "true"}
                        ?hidden=${!group.name}
                      >
                        ${group.name}
                      </div>
                      ${group.entries.map(({ item, index }) => {
                        const active = index === this.activeIndex;
                        const selected = item.value === this.value;
                        return html`<div
                          class="item"
                          part="item"
                          role="option"
                          id=${this.optionId(index)}
                          aria-selected=${selected ? "true" : "false"}
                          aria-disabled=${item.disabled ? "true" : nothing}
                          data-active=${active ? "true" : "false"}
                          @click=${() => this.select(index)}
                        >
                          <span class="item-text">
                            <span>${item.label}</span>
                            ${
                              item.description
                                ? html`<span class="item-description">${item.description}</span>`
                                : nothing
                            }
                          </span>
                          ${
                            selected
                              ? html`<span class="item-check" aria-hidden="true">
                                  <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 14 14"
                                    fill="none"
                                    focusable="false"
                                  >
                                    <path
                                      d="M2.5 7.5 5.5 10.5 11.5 4"
                                      stroke="currentColor"
                                      stroke-width="1.5"
                                      stroke-linecap="round"
                                      stroke-linejoin="round"
                                    />
                                  </svg>
                                </span>`
                              : nothing
                          }
                        </div>`;
                      })}
                    </div>`,
                )
          }
        </div>
        <div class="empty" part="empty" role="status" ?hidden=${filtered.length > 0}>
          ${this.emptyText}
        </div>
      </div>
    `;
  }
}

defineElement("anga-command", AngaCommand);
