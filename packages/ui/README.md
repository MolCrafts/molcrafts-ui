# @molcrafts/ui

Host integrations for scientific viewers. Use a matching React and React DOM 18 or 19 pair and the Fluent React peers for the preview, shadow and React error entries. Plug-ins can resolve React from their host. Import common controls and themes directly from Microsoft.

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

## React error bar

```tsx
import { ErrorBar } from "@molcrafts/ui/react-error";

<ErrorBar sentence="Could not open measurements.csv." detail="Missing column: absorbance" />
```

Both error entries export the same `ErrorBarOptions` type. Supply a complete `sentence` including punctuation and at least one nonblank string for Details. An `explanation` is prose. A technical `detail` preserves line breaks and indentation and omits blank lines. Supply `dismiss` when the host can clear the failure. Render the React bar within the active Fluent provider.

## Native error bar

```ts
import { createNativeErrorBar } from "@molcrafts/ui/native-error";

const bar = createNativeErrorBar({
  sentence: "Could not open measurements.csv.",
  explanation: "A column is missing from the file.",
  detail: "Missing column: absorbance",
  dismiss: () => bar.remove(),
});
host.append(bar);
```

Append the returned element inside a themed document or shadow root. Its styles travel with the element. Enter or Space on Details toggles the diagnostic and keeps focus on the header. The optional dismiss callback belongs to the host. Removing the element also removes its scoped styles.

## Fluent shadow host

Import `@molcrafts/ui/shadow` in the host entry before Fluent first renders, including when the preview itself loads lazily. Render `<FluentShadowRoot root={shadowRoot} theme={theme}>` around children mounted inside that root. It applies the active theme to `:host`, resets bare lists, fieldsets, definition lists, headings and paragraphs inside the shadow, keeps menus and dialogs there, and restores focus when overlays close. The host re-adopts its renderer’s sheets when React replays effects, including in development Strict Mode. Changing the root or unmounting releases the sheets from the previous root. Unmount the React tree when the embed is destroyed.
