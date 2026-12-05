---
"@prastavna/anga": patch
---

Hide inactive tab panels in server-rendered markup. `renderToString` now adds
`hidden` to the panels a hydrated `<anga-tabs>` would hide, so declarative shadow
DOM no longer paints every panel until hydration.
