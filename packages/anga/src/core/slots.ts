/**
 * Slot presence without waiting for `slotchange`.
 *
 * `slotchange` is asynchronous and some DOM shims only fire it for later
 * mutations. Reading the light DOM during `willUpdate` keeps the first render
 * correct on the client and in SSR, where `slotchange` never runs at all.
 */
export function slotHasContent(host: HTMLElement, name = ""): boolean {
  const ELEMENT_NODE = 1;
  const TEXT_NODE = 3;
  const childNodes = host.childNodes as ArrayLike<ChildNode> | undefined;
  if (!childNodes) return false;
  for (const node of Array.from(childNodes)) {
    if (node.nodeType === ELEMENT_NODE) {
      const element = node as Element;
      if ((element.getAttribute("slot") ?? "") === name) return true;
    } else if (node.nodeType === TEXT_NODE && !name) {
      if (node.textContent?.trim()) return true;
    }
  }
  return false;
}
