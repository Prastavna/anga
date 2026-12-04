/**
 * Top-layer helpers.
 *
 * Surfaces that can be clipped by an ancestor (a dialog, a scrolling pane) are
 * rendered in the top layer with the Popover API. The fallback keeps unit tests
 * and older engines working: the element is simply shown in place.
 */
type PopoverElement = HTMLElement & {
  showPopover?: () => void;
  hidePopover?: () => void;
  matches?: (selector: string) => boolean;
};

export function showPopover(element: HTMLElement): void {
  const el = element as PopoverElement;
  if (typeof el.showPopover === "function") {
    try {
      const open = el.matches?.(":popover-open") ?? false;
      if (!open) el.showPopover();
      return;
    } catch {
      // Invalid state or a shim without popover support: fall through.
    }
  }
  element.setAttribute("open", "");
}

export function hidePopover(element: HTMLElement): void {
  const el = element as PopoverElement;
  if (typeof el.hidePopover === "function") {
    try {
      el.hidePopover();
      return;
    } catch {
      // Already closed or unsupported.
    }
  }
  element.removeAttribute("open");
}

export function isPopoverOpen(element: HTMLElement): boolean {
  const el = element as PopoverElement;
  if (typeof el.matches === "function") {
    try {
      if (el.matches(":popover-open")) return true;
    } catch {
      // Unsupported selector.
    }
  }
  return element.hasAttribute("open");
}
