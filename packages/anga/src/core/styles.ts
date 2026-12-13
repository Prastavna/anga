import { css } from "lit";

/**
 * Baseline for every shadow root. Components must be safe to drop into any
 * document: no assumptions about font, colour or box model.
 */
export const baseStyles = css`
  :host {
    box-sizing: border-box;
    display: inline-block;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
    -webkit-tap-highlight-color: transparent;
  }

  :host([hidden]) {
    display: none !important;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
    /* Hidden captions and tables must never take a pointer from the chart. */
    pointer-events: none;
  }

  .anga-icon {
    display: block;
    inline-size: 1em;
    block-size: 1em;
  }

  :focus-visible {
    outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
    outline-offset: var(--anga-focus-ring-offset, 2px);
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
`;
