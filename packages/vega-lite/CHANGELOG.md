# @molcrafts/ui-vega-lite

## 0.2.0-alpha.1

### Patch Changes

- Failures, loading states and chart values use Fluent's own components as they come. `ErrorBar` and `createNativeErrorBar` keep the default layout, type and colors of Fluent's message bar and accordion, and a long diagnostic scrolls from the keyboard. The Vega viewers show Fluent's spinner while loading and Fluent's tooltip for mark values, and `<molcrafts-chart>` shows Fluent's spinner. Workspace tabs close with a Fluent button and mark unsaved changes with a Fluent badge. Tab and preview titles show their full text in a Fluent tooltip instead of the browser's `title`.
- `VegaLiteView` accepts `aspectRatio`: the plot keeps that width-to-height ratio in any container, and resizing keeps the same View and its signals.
- Updated dependencies
- Updated dependencies [a06a578]
  - @molcrafts/ui@0.2.0-alpha.1
  - @molcrafts/ui-vega@0.2.0-alpha.1

## 0.2.0-alpha.0

### Minor Changes

- 97d8de2: Remove the UI root barrel, styles.css, utils and workflow entries. Import controls and themes directly from Microsoft Fluent UI. The preview mounts now take (host, optionsOrState, { theme }?) and supply their own shadow-root styles. Hosts can also import FluentShadowRoot from @molcrafts/ui/shadow. The ui-tokens, ui-web-components and unpublished ui-markdown packages are retired. The chart viewers consume the host's Fluent theme. The conformance command checks the surviving imports.
  
  Every conformance finding fails the check. C1.3 covers TypeScript project paths and build and test aliases. The preview exposes its mounts, action contract and filename helper. Unused arc, bar and plot wrappers are removed. The Vega handle exports SVG. Signal and data updates use props, and `onReady` supplies the official View. Publication figures respect explicit author typography. The native chart accepts its specification in a child JSON script, keeps publication ink on light paper and redraws when its content changes.
  
  Constitution 2.4 standardizes teal. C2.7 validates declared ramps. Technical failures move into disclosures. Publication presets no longer take mode or host ink.
  
  Constitution 2.5 makes the preview and chart empty state one message with an optional labeled action. The native chart uses the same composition. Icon commands expose their bound shortcut in their name and tooltip. Conformance checks icon-only Fluent commands and tabs. The 3.0 conformance command checks the owner’s field appearances (C5.1) and detects plain form controls (C1.1) in JSX, HTML templates and DOM construction. It retires product property naming, casing and selector restrictions. Remove the unused product field from conformance configurations. The native chart opens its file picker from a Fluent button. C1.1 recognizes detached browser file and directory pickers, including cancellation handlers.

### Patch Changes

- 97d8de2: Chart errors expose their diagnostic through a collapsible Fluent accordion in the React viewers and the chart element. The Details button supports Enter and Space. The Vega viewer and embedded preview use `ErrorBar` from the dedicated `@molcrafts/ui/react-error` entry. The chart element uses the public `createNativeErrorBar` composition from `@molcrafts/ui/native-error`. Native hosts can import it independently of React and plotting engines. Both error bars accept the host’s sentence, an explanation or technical detail or both, and an optional dismiss callback.
- ba3cab6: `<molcrafts-chart>` fills its host and measures the host instead of the surface Vega sizes, so a chart no longer grows on every resize. A host size wins over a numeric `height`/`width` in the author spec, and nominal axis labels stay horizontal.
- Updated dependencies [97d8de2]
- Updated dependencies [ba3cab6]
- Updated dependencies [97d8de2]
- Updated dependencies [ddc04e1]
- Updated dependencies [efa5edf]
  - @molcrafts/ui@0.2.0-alpha.0
  - @molcrafts/ui-vega@0.2.0-alpha.0

## 0.1.0-alpha.1

### Minor Changes

- `@molcrafts/ui-vega/preset` applies MolPlot's scienceplots figure theme as an opt-in, and `@molcrafts/ui-vega/view` exposes the framework-free renderer. `@molcrafts/ui-vega-lite/element` and the self-contained `browser.js` register `<molcrafts-chart>`, which renders one Vega-Lite JSON spec without React. Tooltips show a single anonymous `tooltip` field as its text and stay inside the chart.

### Patch Changes

- Updated dependencies
  - @molcrafts/ui-vega@0.1.0-alpha.1

## 0.1.0-alpha.0

### Minor Changes

- 606108a: VegaView and VegaLiteView render `label` as a visible figure title and `description` as a caption shown once the chart is ready. Add `labelHidden` to keep the label as the accessible name without drawing it. An explicit `width` now includes the frame padding instead of clipping the plot. The default error alert shows the caught message. Axis titles use regular weight.
- 6ab0276: Add optional native Vega View and shared Vega-Lite compiler adapters, lifecycle/theme/data/signal/export contracts and consumer stories. Keep core UI independent of plotting runtimes. Constrain ScrollArea content sizing for wide tables.

### Patch Changes

- Updated dependencies [606108a]
- Updated dependencies [6ab0276]
  - @molcrafts/ui-vega@0.1.0-alpha.0
