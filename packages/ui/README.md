# @molcrafts/ui

React 19 host integrations for scientific viewers. Install the declared React, ReactDOM and Fluent peers in the host. Import common controls and themes directly from Microsoft.

## Embedded preview

```ts
import { mountPreviewHeader, mountPreviewNotice } from "@molcrafts/ui/preview";

const header = mountPreviewHeader(headerHost, {
  product: "MolPlot", productMarkUrl: "/icons/molplot.svg", title: "Emission spectrum", mode: "readonly", actions: [],
}, { theme: "dark" });
const notice = mountPreviewNotice(noticeHost, { kind: "loading" }, { theme: "dark" });
notice.update({ kind: "ready" });
header.update({ title: "Spectrum at 298 K" });
header.setTheme("light");
header.destroy();
notice.destroy();
```

Use a dedicated host for each mount. The header owns its shadow tree and accepts grouped button, controlled toggle and menu actions. Read-only mode filters mutating commands. Disabled actions, single-key shortcuts and overflow are part of the preview contract. Updates replace the supplied header fields. Empty notices take one short `message` and an optional `action: { label, run }`. The host supplies the product icon URL. The name labels the mark and its tooltip. Errors take one user-facing sentence, optional `explanation`, and technical `detail`. Details opens the diagnostic in place. Put Open or another recovery command in the host toolbar. The mode is fixed for the mount. Place the notice host over the canvas. It owns loading, empty and error states and hides itself when ready. Omitting the theme follows the system preference. Destroy releases listeners, portals, styles and mounted content. Destroying a notice restores the host’s original hidden state.

## Fluent shadow host

Import `@molcrafts/ui/shadow` in the host entry before Fluent first renders, including when the preview itself loads lazily. Render `<FluentShadowRoot root={shadowRoot} theme={theme}>` around children mounted inside that root. It applies the active theme to `:host`, resets bare lists, fieldsets, definition lists, headings and paragraphs inside the shadow, keeps menus and dialogs there, and restores focus when overlays close. The host re-adopts its renderer’s sheets when React replays effects, including in development Strict Mode. Changing the root or unmounting releases the sheets from the previous root. Unmount the React tree when the embed is destroyed.
