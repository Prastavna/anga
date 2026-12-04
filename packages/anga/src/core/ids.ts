let sequence = 0;

/**
 * A per-realm suffix keeps ids unique when a server-rendered page hydrates and
 * then creates more instances: the client's counter restarts at zero, so
 * `anga-input-1` would otherwise collide with `anga-input-1` from the server.
 *
 * Hydration still reuses the server ids because the declarative shadow roots are
 * not re-rendered. Only *new* elements use the client counter.
 */
const session =
  typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);

/** Monotonic ids, generated lazily so SSR stays safe. */
export function nextId(prefix = "anga"): string {
  sequence += 1;
  return `${prefix}-${session}-${sequence}`;
}

/** Test hook: makes id output deterministic within a test file. */
export function resetIdSequence(): void {
  sequence = 0;
}
