/**
 * Server-render fix-up for tabs.
 *
 * A Lit server renderer instantiates a detached element, so `<anga-tabs>` never
 * sees its slotted `<anga-tab-panel>` children while rendering. That leaves the
 * inactive panels visible in the first HTML response: the declarative shadow
 * root cannot hide them and the client only reconciles at hydration, which
 * shows every panel for a frame.
 *
 * The markup returned by the renderer does contain the light DOM, so this
 * module walks it and adds `hidden` to the panels the client would hide. The
 * element contract is unchanged: `sync()` keeps `hidden` in step afterwards,
 * and authored `hidden` attributes are respected.
 */
import { parse, parseFragment } from "parse5";
import type { DefaultTreeAdapterMap } from "parse5";

type Node = DefaultTreeAdapterMap["node"];
type Element = DefaultTreeAdapterMap["element"];

/** Matches templates that contain a full document rather than a fragment. */
const PAGE_TAGS = /^(\s|<!--[^(-->)]*-->)*(<(!doctype|html|head|body))/i;

const isElement = (node: Node): node is Element => "tagName" in node;

const attribute = (element: Element, name: string): string | undefined =>
  element.attrs.find((attr) => attr.name === name)?.value;

function elementChildren(element: Element): Element[] {
  return element.childNodes.filter(isElement);
}

/**
 * Mirror the panel the client will select: `value` targets a tab by panel
 * name, otherwise the first enabled tab wins, otherwise the first panel.
 */
function activePanel(tabs: Element, panels: Element[]): Element | undefined {
  const value = attribute(tabs, "value") ?? "";
  const tabElements = elementChildren(tabs).filter((child) => child.tagName === "anga-tab");

  if (value) {
    const index = tabElements.findIndex(
      (tab, position) => (attribute(tab, "panel") ?? String(position)) === value,
    );
    if (index >= 0) {
      const tab = tabElements[index]!;
      const disabled = tab.attrs.some((attr) => attr.name === "disabled");
      // A disabled target is skipped on the client too.
      if (!disabled) {
        return panels.find((panel) => (attribute(panel, "name") ?? "") === value) ?? panels[index];
      }
    } else {
      // Data-driven tabs have no tab children in server markup; match the
      // panel by name.
      const byName = panels.find((panel) => (attribute(panel, "name") ?? "") === value);
      if (byName) return byName;
    }
    // An unknown value is not an error the client reports: it selects the first
    // enabled tab instead, so fall through to the same default.
  }

  if (tabElements.length > 0) {
    let index = tabElements.findIndex((tab) => !tab.attrs.some((attr) => attr.name === "disabled"));
    if (index < 0) index = 0;
    const tab = tabElements[index]!;
    // `<anga-tab panel>` names the panel; index is the fallback pairing.
    const key = attribute(tab, "panel") ?? String(index);
    return panels.find((panel) => (attribute(panel, "name") ?? "") === key) ?? panels[index];
  }

  // Data-driven tabs have no tab children in server markup. If `value` is
  // present we already handled it; without it the client cannot select yet.
  return undefined;
}

interface Edit {
  at: number;
  text: string;
}

function collect(tabs: Element, edits: Edit[]): void {
  const panels = elementChildren(tabs).filter((child) => child.tagName === "anga-tab-panel");
  // If the author hid anything themselves, leave their markup alone.
  if (panels.length === 0 || panels.some((panel) => attribute(panel, "hidden") !== undefined)) {
    return;
  }

  const target = activePanel(tabs, panels);
  if (!target) return;

  for (const panel of panels) {
    if (panel === target) continue;
    const startTag = panel.sourceCodeLocation?.startTag;
    if (!startTag) continue;
    // Insert after the tag name so self-closing tags stay valid.
    edits.push({ at: startTag.startOffset + 1 + panel.tagName.length, text: " hidden" });
  }
}

function walk(node: { childNodes: Node[] }, edits: Edit[]): void {
  for (const child of node.childNodes) {
    if (!isElement(child)) continue;
    if (child.tagName === "anga-tabs") collect(child, edits);
    walk(child, edits);
  }
}

/**
 * Add `hidden` to the panels a hydrated `<anga-tabs>` would hide, so the first
 * paint matches the final state. Returns the input untouched when there are no
 * tabs to fix.
 */
export function markInactivePanels(markup: string): string {
  if (!markup.includes("<anga-tabs")) return markup;

  const options = { sourceCodeLocationInfo: true } as const;
  const tree = PAGE_TAGS.test(markup) ? parse(markup, options) : parseFragment(markup, options);

  const edits: Edit[] = [];
  walk(tree, edits);
  if (edits.length === 0) return markup;

  // Splice from the end so earlier offsets stay valid.
  edits.sort((a, b) => b.at - a.at);
  let result = markup;
  for (const edit of edits) {
    result = result.slice(0, edit.at) + edit.text + result.slice(edit.at);
  }
  return result;
}
