import type { SsrCase } from "./types.ts";
import { timeInputCase } from "./time-input.ts";

/** SSR cases added after the original gate. One module per component. */
export const extraCases: SsrCase[] = [timeInputCase];
