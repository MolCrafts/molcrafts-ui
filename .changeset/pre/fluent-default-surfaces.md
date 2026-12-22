---
"@molcrafts/ui": minor
"@molcrafts/ui-vega": patch
"@molcrafts/ui-vega-lite": patch
---

Failures, loading states and chart values use Fluent's own components as they come. `ErrorBar` and `createNativeErrorBar` keep the default layout, type and colors of Fluent's message bar and accordion, and a long diagnostic scrolls from the keyboard. The Vega viewers show Fluent's spinner while loading and Fluent's tooltip for mark values, and `<molcrafts-chart>` shows Fluent's spinner. Workspace tabs close with a Fluent button and mark unsaved changes with a Fluent badge. Tab and preview titles show their full text in a Fluent tooltip instead of the browser's `title`.
