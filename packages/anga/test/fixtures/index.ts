/**
 * Manifest fixtures added after the original table. A component owns one file
 * so adding it does not edit the shared manifest test.
 */
import { timeInputFixture } from "./time-input.ts";
import { maskedInputFixture } from "./masked-input.ts";

export const fixtures: Record<string, Record<string, unknown>> = {
  "anga-time-input": timeInputFixture,
  "anga-masked-input": maskedInputFixture,
};
