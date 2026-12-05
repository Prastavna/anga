---
"@prastavna/anga": minor
---

Add the composer slice: `anga-prompt-input` and `anga-attachment`.

`anga-prompt-input` completes the conversation layer. It is a labelled
`role="group"`, never a nested form, with a textarea that grows to `max-rows`,
the `actions` and `send` slots, and a built-in send/stop control. Enter sends,
Shift+Enter inserts a newline, IME composition never submits, and paste,
drag/drop or the attach button add files filtered by `accept`. `submit` reports
`{ text, files }` and the composer clears itself; `status="streaming"` turns the
default control into Stop and fires `stop`.

`anga-attachment` is the file chip used by the composer and by saved turns. It
renders a thumbnail or file-type badge, the name and formatted size, an
accessible progress bar while uploading, and remove/retry actions. It does not
upload: the app owns status and transport.

Both follow the manifest pipeline: generated React and Vue adapters,
per-component subpath exports, SSR cases, web/React/Vue conformance and
Playwright coverage for real keyboard, IME, paste/drop and the send/stop switch.
The playground `/chat.html` fixture and the `/docs/#/chat` page use the composer
end to end.
