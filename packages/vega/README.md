# @molcrafts/ui-vega

React viewer for official Vega specifications under the host FluentProvider. The optional
`/view` entry exports `mountVegaSvg(container, spec)` for framework-independent hosts.
Run the returned view with `runAsync()` and call `finalize()` on teardown.
The `/preset` entry exports `prepareChartSpec` and the scienceplots publication presets.

```tsx
import { VegaView, type VegaViewHandle } from "@molcrafts/ui-vega";
<VegaView label="Experiment measurements" description="Measurements increase over time."
  spec={vegaSpec} height={240} renderer="svg" />;
```

Accepts official Vega Spec only. No compiler, vega-embed, MolPlot or custom IR.
The runtime is dynamically imported after mounting. SSR imports do not initialize
a View. Default renderer is SVG; canvas is supported. A stable synchronous or asynchronous `spec(theme)` factory
can map chart chrome to inherited semantic colors. Keep data colors fixed and measure mark contrast on the rendered surface. `createChartConfig(theme)` supplies Fluent defaults from runtime font/color/size tokens.
User spec config takes precedence
over default axis/legend/title typography. Explicit data palettes stay product-owned.
The viewer probes resolved values inside the nearest Fluent theme and follows token changes, including nested providers.

`label` is required and visible. It is the figure title and its accessible name.
Set `labelHidden` when the page already titles the figure: the label stays the
accessible name and is not drawn.
`description` is visible once the chart is ready, and hidden while loading, empty,
or failed. It is linked with `aria-describedby`. Applications must supply a readable
table or summary for complex charts. The figure is in tab order. The renderer DOM
is aria-hidden. Tooltip strings and objects are rendered as React text, never
injected HTML. A tooltip does not replace the accessible data alternative.

Width defaults to the available container and follows ResizeObserver. Height defaults
to 240 CSS pixels. For a plot that keeps its proportions, pass `aspectRatio={4 / 3}` and
give the specification `autosize: { type: "fit", contains: "padding" }`. A positive
finite ratio takes precedence over `height`; it covers the plot, without the title and
caption. Resizing keeps the same View and its signals. `VegaLiteView` accepts the same
prop for single plots. Explicit width/height select chart view dimensions; specs can
supply their own autosize behavior. Pass stable objects/factories to avoid unnecessary
recreation. New spec/renderer/theme replaces the View; data/signals update it in place.
Removed data/signal keys are not reset implicitly: pass empty data or a reset value.
Loading and empty dispose the current View. An empty chart takes an `empty` object with `density` ("pane" or "panel"), one short `message` and an optional `action: { label, run }`. Errors name the figure. The Details button in the Fluent accordion opens and closes the original error message with Enter or Space. Recovery belongs in the host toolbar. Pass the corrected specification or remount the viewer to retry the same specification.
`onError` receives that same Error.
Each render generation owns its DOM and finalizes on replacement/unmount; stale
async work cannot install a View or call ready after cleanup.

Use `signalNames` + `onSignalChange` for selected signal subscriptions. `onReady`
exposes the official View. `viewRef` exposes `exportSVG()`, which rejects before the view is ready. Native div attributes,
className/style/ref are available.

Remote specs/data follow Vega's loader and expression behavior. Only use trusted
specs; this viewer is not a security sandbox. Browser export of remote images depends
on same-origin/CORS policy. The React viewers consume the Fluent host theme. Use the publication preset to prepare scientific figures.
