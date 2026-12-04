import { css } from "lit";

/**
 * Shared chrome for form controls: label, hint, error, required marker and the
 * focus treatment. Every control uses the same tokens so a form looks coherent
 * without the app styling anything.
 */
export const controlStyles = css`
  .field {
    display: inline-flex;
    flex-direction: column;
    gap: var(--anga-space-2, 0.5rem);
    inline-size: 100%;
    min-inline-size: 0;
  }

  .label {
    font-size: var(--anga-font-size-sm, 0.875rem);
    font-weight: 500;
    line-height: 1.2;
    color: var(--anga-color-fg, inherit);
  }

  .required {
    color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
  }

  .hint {
    font-size: var(--anga-font-size-xs, 0.75rem);
    line-height: 1.5;
    color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
  }

  .error {
    font-size: var(--anga-font-size-xs, 0.75rem);
    line-height: 1.5;
    color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
  }

  :host([disabled]) .label,
  :host([disabled]) .hint,
  :host([disabled]) .error,
  :host([data-anga-form-disabled]) .label,
  :host([data-anga-form-disabled]) .hint,
  :host([data-anga-form-disabled]) .error {
    opacity: 0.5;
  }
`;
