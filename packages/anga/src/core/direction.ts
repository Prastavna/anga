/**
 * Read the resolved direction of an element.
 *
 * The computed style handles CSS and inherited `dir` values. The attribute walk
 * is a fallback for DOM shims that do not resolve direction. This lives outside
 * the element module so chart code can read direction without registering a
 * second custom element.
 */
export function getDirection(element: Element): "ltr" | "rtl" {
  let node: Element | null = element;
  while (node) {
    const value = node.getAttribute("dir");
    if (value === "rtl") return "rtl";
    if (value === "ltr") return "ltr";

    const root = node.getRootNode?.();
    if (typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot) {
      node = root.host;
      continue;
    }

    node = node.parentElement;
  }

  if (typeof getComputedStyle === "function" && getComputedStyle(element).direction === "rtl") {
    return "rtl";
  }

  return "ltr";
}
