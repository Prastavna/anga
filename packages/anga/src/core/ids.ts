let sequence = 0;

/** Monotonic ids. Generated lazily (never in a field initialiser) so SSR stays stable. */
export function nextId(prefix = "anga"): string {
  sequence += 1;
  return `${prefix}-${sequence}`;
}

/** Test hook: makes id output deterministic across a test file. */
export function resetIdSequence(): void {
  sequence = 0;
}
