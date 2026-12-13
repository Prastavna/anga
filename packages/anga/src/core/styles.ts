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

  @media print {
    :host {
      color: black;
      background: transparent;
      box-shadow: none !important;
    }
  }

  @media (forced-colors: active) {
    :host {
      forced-color-adjust: auto;
    }

    :focus-visible {
      outline: 2px solid CanvasText;
      outline-offset: 2px;
    }

    button,
    input,
    select,
    textarea {
      border-color: ButtonText;
    }

    button:disabled,
    input:disabled,
    select:disabled,
    textarea:disabled {
      color: GrayText;
    }

    .control,
    .panel,
    .surface,
    .popup,
    .popover {
      border-color: CanvasText;
      background-color: Canvas;
    }

    .track {
      border: 1px solid CanvasText;
      background-color: Canvas;
    }

    .thumb {
      background-color: ButtonText;
    }

    [aria-current="page"],
    [aria-selected="true"],
    [aria-checked="true"],
    [aria-pressed="true"] {
      background-color: Highlight;
      color: HighlightText;
    }

    .bubble,
    .root,
    .handle,
    .frame,
    .kbd,
    .indicator,
    .skeleton,
    .spinner {
      border-color: CanvasText;
    }

    .root,
    .bubble {
      background-color: Canvas;
    }

    .fill,
    .bar {
      background-color: Highlight;
    }

    .skeleton {
      background-color: ButtonFace;
    }

    a {
      color: LinkText;
    }
  }
`;
