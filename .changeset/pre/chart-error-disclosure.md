---
"@molcrafts/ui": minor
"@molcrafts/ui-vega": patch
"@molcrafts/ui-vega-lite": patch
---

Chart errors expose their diagnostic through a collapsible Fluent accordion in the React viewers and the chart element. The Details button supports Enter and Space. The Vega viewer and embedded preview use `ErrorBar` from the dedicated `@molcrafts/ui/react-error` entry. The chart element uses the public `createNativeErrorBar` composition from `@molcrafts/ui/native-error`. Native hosts can import it independently of React and plotting engines. Both error bars accept the host’s sentence, an explanation or technical detail or both, and an optional dismiss callback.
