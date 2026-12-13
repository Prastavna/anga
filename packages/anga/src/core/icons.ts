import type { IconNode } from "@prastavna/icons/core";

/**
 * One icon in the ANGA registry.
 *
 * The nodes are plain data. The renderer never needs `innerHTML`, so an icon is
 * safe in declarative shadow DOM and under a Trusted Types policy.
 */
export interface IconDefinition {
  name: string;
  viewBox: string;
  nodes: readonly IconNode[];
  variant: "outline" | "filled";
}

/**
 * Anything the registry accepts. A function from `@prastavna/icons` satisfies
 * this shape: it exposes `nodes`, `viewBox` and `variant`.
 */
export interface IconSource {
  iconName?: string;
  viewBox?: string;
  variant?: "outline" | "filled";
  nodes?: readonly IconNode[];
}

const registry = new Map<string, IconDefinition>();

/**
 * Register one icon under a stable name.
 *
 * The name is the value used by `<anga-icon name="…">`. Register the same icon
 * under a second name if the app uses both a short and a qualified name.
 */
export function registerIcon(name: string, source: IconSource): void {
  if (!source.nodes || source.nodes.length === 0) {
    throw new Error(
      `Icon "${name}" has no structured nodes. Upgrade @prastavna/icons to 0.1.0 or pass { nodes, viewBox }.`,
    );
  }

  const definition: IconDefinition = {
    name,
    viewBox: source.viewBox ?? "0 0 24 24",
    nodes: source.nodes,
    variant: source.variant ?? "outline",
  };

  registry.set(name, definition);

  // A filled icon from `@prastavna/icons` has a stable name such as
  // `star-filled`. Index it too, so `registerIcons({ star, starFilled })`
  // resolves `variant="filled"` without a hand-written `-filled` key.
  if (source.variant === "filled" && source.iconName && source.iconName !== name) {
    registry.set(source.iconName, definition);
  }
}

/** Register a map of icons in one call. */
export function registerIcons(icons: Record<string, IconSource>): void {
  for (const [name, source] of Object.entries(icons)) {
    registerIcon(name, source);
  }
}

/** Resolve one icon without variant fallback. */
export function getIcon(name: string): IconDefinition | undefined {
  return registry.get(name);
}

/**
 * Resolve an icon for a variant.
 *
 * A filled request falls back to the outline definition when no filled icon is
 * registered. Filled variants are still experimental in `@prastavna/icons`, so
 * the outline is the safe default.
 */
export function resolveIcon(name: string, variant = "outline"): IconDefinition | undefined {
  if (!name) return undefined;
  if (variant === "filled") return registry.get(`${name}-filled`) ?? registry.get(name);
  return registry.get(name);
}

/** Names currently in the registry. Useful for tests and tooling. */
export function iconNames(): string[] {
  return [...registry.keys()].sort();
}
