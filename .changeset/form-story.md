---
"@prastavna/anga": minor
---

Finish the form story with a button, a checkbox group and form-level validation.

- `anga-button` is a native button with `primary`, `secondary`, `outline` and
  `danger` variants, three sizes, a `loading` state, and real `submit`/`reset`
  behaviour through the form owner. It forwards `aria-label`, `aria-pressed`,
  `aria-expanded` and `aria-haspopup` to the native button.
- `anga-checkbox-group` is the sibling of `anga-radio-group`: data options, one
  group label/hint/error, array-valued `v-model`, `required` meaning at least one
  checked option, and repeated FormData entries under one name.
- `anga-error-summary` and `validateForm(form)` add the form-level layer. The
  helper returns labelled errors in document order; the summary renders an alert,
  can take focus after a failed submit, and focuses the matching control when an
  entry is activated.
- Manifests can mark native DOM events. `anga-button` uses this for `click`, so
  the React adapter attaches `onClick` while Vue keeps its native binding.
