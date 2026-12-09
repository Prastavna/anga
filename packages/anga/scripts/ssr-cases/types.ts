import type { TemplateResult } from "lit";

export interface SsrCase {
  tag: string;
  template: TemplateResult;
  contains: string[];
}
