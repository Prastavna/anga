/**
 * Shared menu navigation.
 *
 * A menu and a submenu have the same job: own a flat list of enabled entries,
 * move real focus through them and keep typeahead honest. Keeping that in one
 * place means a submenu cannot drift from the top-level menu.
 */
export interface MenuEntry extends HTMLElement {
  disabled?: boolean;
  type?: string;
  checked?: boolean;
  name?: string;
  value?: string;
  label?: string;
}

export interface SubmenuEntry extends MenuEntry {
  open: boolean;
  close(restoreFocus?: boolean): void;
}

const OWNERS = new Set(["anga-menu", "anga-submenu", "anga-context-menu", "anga-menubar"]);

const ENTRY_SELECTOR = "anga-menu-item, anga-submenu";

/** Whether `entry` belongs directly to `root`, not to a nested menu surface. */
export function ownsEntry(root: Element, entry: Element): boolean {
  if (entry === root) return true;
  let node: Element | null = entry.parentElement;
  while (node) {
    if (node === root) return true;
    if (OWNERS.has(node.localName)) return false;
    node = node.parentElement;
  }
  return false;
}

/** Entries in the source order of `root`, excluding nested submenu contents. */
export function menuEntries(root: Element): MenuEntry[] {
  return Array.from(root.querySelectorAll<MenuEntry>(ENTRY_SELECTOR)).filter((entry) =>
    ownsEntry(root, entry),
  );
}

export function isSubmenu(entry: Element): entry is SubmenuEntry {
  return entry.localName === "anga-submenu";
}

export function enabledEntries(entries: MenuEntry[]): MenuEntry[] {
  return entries.filter((entry) => !entry.disabled);
}

/** The deepest entry on the event path that belongs directly to `root`. */
export function entryFromEvent(root: Element, event: Event): MenuEntry | undefined {
  for (const node of event.composedPath()) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.localName !== "anga-menu-item" && node.localName !== "anga-submenu") continue;
    const entry = node as MenuEntry;
    if (ownsEntry(root, entry)) return entry;
  }
  return undefined;
}

export function focusEntry(entries: MenuEntry[], index: number): void {
  const enabled = enabledEntries(entries);
  if (enabled.length === 0) return;
  const target = index < 0 ? enabled.at(-1) : enabled[index];
  target?.focus();
}

export function moveEntry(entries: MenuEntry[], from: MenuEntry | undefined, delta: 1 | -1): void {
  const enabled = enabledEntries(entries);
  if (enabled.length === 0) return;
  const current = from ? enabled.indexOf(from) : -1;
  const next =
    current < 0
      ? delta > 0
        ? 0
        : enabled.length - 1
      : (current + delta + enabled.length) % enabled.length;
  enabled[next]?.focus();
}

export function entryLabel(entry: MenuEntry): string {
  if (isSubmenu(entry)) return (entry.label ?? "").trim();
  return (entry.textContent ?? "").trim();
}

/** Toggle a checkbox or radio entry and emit its change event. */
export function toggleEntry(entry: MenuEntry, entries: MenuEntry[]): void {
  if (entry.disabled) return;

  if (entry.type === "checkbox") {
    entry.checked = !entry.checked;
    dispatchChange(entry);
  } else if (entry.type === "radio") {
    if (entry.checked) return;
    for (const other of entries) {
      if (
        other !== entry &&
        !isSubmenu(other) &&
        other.type === "radio" &&
        other.name === entry.name
      ) {
        other.checked = false;
      }
    }
    entry.checked = true;
    dispatchChange(entry);
  }
}

export function selectionDetail(entry: MenuEntry): { value: string; checked?: boolean } {
  const value = entry.value ?? "";
  return entry.type === "item" || entry.type === undefined
    ? { value }
    : { value, checked: Boolean(entry.checked) };
}

function dispatchChange(entry: MenuEntry): void {
  entry.dispatchEvent(
    new CustomEvent("change", {
      detail: { value: entry.value ?? "", checked: Boolean(entry.checked) },
      bubbles: true,
      composed: true,
    }),
  );
}
