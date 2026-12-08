import { expect } from "vite-plus/test";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Wait for every custom element in `root` to finish its update cycle. */
export async function settle(root: ParentNode = document): Promise<void> {
  await tick();
  const nodes = Array.from(root.querySelectorAll("*"));
  await Promise.all(
    nodes.map(async (node) => {
      const update = (node as unknown as { updateComplete?: Promise<unknown> }).updateComplete;
      if (update) await update;
    }),
  );
  await tick();
}

/** Mount markup straight into the document and settle it. */
export async function mount(markup: string): Promise<HTMLDivElement> {
  const host = document.createElement("div");
  host.innerHTML = markup;
  document.body.append(host);
  await settle(host);
  return host;
}

export function shadowOf(element: HTMLElement): ShadowRoot {
  const root = element.shadowRoot;
  if (!root) throw new Error(`${element.localName} has no shadow root`);
  return root;
}

export function keydown(target: Element, key: string, init: KeyboardEventInit = {}): void {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      composed: true,
      cancelable: true,
      ...init,
    }),
  );
}

/** Clean up between tests. Dialogs close first so top-layer state is released. */
export function cleanup(): void {
  for (const dialog of document.querySelectorAll<HTMLElement & { close?: () => void }>(
    "anga-dialog[open], anga-alert-dialog[open], anga-sheet[open], anga-drawer[open]",
  )) {
    dialog.close?.();
  }
  document.body.innerHTML = "";
  document.documentElement.style.overflow = "";
}

export { expect };
