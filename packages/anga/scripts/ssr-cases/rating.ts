import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const ratingCase: SsrCase = {
  tag: "anga-rating",
  template: html`<anga-rating
    label="Rating"
    name="rating"
    value="3"
    max="5"
    required
    hint="Hint"
    error="Error"
  ></anga-rating>`,
  contains: [
    'part="field"',
    'part="label"',
    'part="control"',
    'part="star"',
    'part="star-fill"',
    'part="hint"',
    'part="error"',
    'role="radiogroup"',
    'type="radio"',
    "Rating",
    "Hint",
  ],
};
