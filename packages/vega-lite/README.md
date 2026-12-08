# @molcrafts/ui-vega-lite

`@molcrafts/ui-vega-lite` is the Vega-Lite package of
[MolCrafts UI](../../README.md). It compiles a Vega-Lite specification to Vega
and draws the result with the viewer of
[`@molcrafts/ui-vega`](../vega/README.md); it contains no renderer of its own
and does not use vega-embed. It also defines `<molcrafts-chart>`, the custom
element that draws a chart on a page without React, and builds the browser
bundle that registers it.

The package depends on `vega-lite`, on `@molcrafts/ui-vega` for the viewer, the
framework-independent view and the publication presets, and on `@molcrafts/ui`
for the native error bar. A host that draws only Vega specifications imports
`@molcrafts/ui-vega` alone and does not load the compiler. Requirements,
installation, the build and the other packages are described in the
[root README](../../README.md).

## Entries

- `@molcrafts/ui-vega-lite`
  - `compileVegaLite(spec)`: returns a promise for the compiled Vega
    specification; `vega-lite` is imported on the first call
  - `VegaLiteView`: the React viewer. `spec` is a Vega-Lite top-level
    specification or a function of the host theme that returns one; every
    other property, the ref and the loading, empty and error states are those
    of `VegaView`
  - `VegaLiteSpec`: the Vega-Lite `TopLevelSpec` type
- `@molcrafts/ui-vega-lite/element`
  - `defineMolcraftsChart()`: registers `<molcrafts-chart>`. It is idempotent
    and does nothing where `customElements` is absent, so the module can be
    imported during server rendering
- `@molcrafts/ui-vega-lite/browser.js`
  - A bundled module that calls `defineMolcraftsChart()` when loaded. It is
    deployed together with the sibling chunks in `dist/browser/`

## Viewer

`VegaLiteView` merges the chart defaults of the host Fluent theme under the
`config` of the specification, so the axis, legend and title settings of the
author take precedence, and compiles again when the inherited theme changes.
Signal and data names are those of the compiled Vega specification: data that
is updated from outside needs a named source data set, and signal names are
read from the compiled specification before subscribing.

```tsx
import { VegaLiteView } from "@molcrafts/ui-vega-lite";

<VegaLiteView
  label="Measurements"
  description="Three observed values."
  spec={{
    data: { values: [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 1 }] },
    mark: "point",
    encoding: {
      x: { field: "x", type: "quantitative" },
      y: { field: "y", type: "quantitative" },
    },
  }}
/>;
```

Importing the package from a lazily loaded route or component keeps the
compiler out of the entry bundle of the host; splitting the npm packages does
not do that by itself.

## Chart element

`<molcrafts-chart>` reads a Vega-Lite specification from a child
`<script type="application/json">`, applies a publication preset from
`@molcrafts/ui-vega/preset`, compiles the result and draws it as SVG.

- Attributes
  - `preset`: `molplot` (the default) or `molplot-paper`
  - `aspect`: the aspect ratio of the element as `W:H`; 4:3 when absent
  - `interactive`: `false` leaves out the pan and zoom that are otherwise
    bound to quantitative and temporal axes
  - `label`: the figure title and accessible name; `Chart` when absent
  - `label-hidden`: keeps the label as the accessible name without drawing it
- Method
  - `openFile()`: opens a file picker and replaces the specification with the
    chosen JSON file
- States, reported in `data-state`
  - `loading` and `ready`
  - `empty`: the inline `values` array of the specification is empty; the
    element shows an Open chart file button
  - `error`: the preset is unknown, the script is missing or is not valid
    JSON, or compilation fails; the element shows the native error bar with
    the diagnostic behind Details

The element redraws when the script content, an attribute or its own size
changes. Publication marks and print ink stay on the light paper of the preset
in both colour modes of the host.

```html
<script type="module" src="./browser.js"></script>
<molcrafts-chart preset="molplot" aspect="16:10" label="Chart" label-hidden>
  <script type="application/json">
    { "mark": "line", "data": { "values": [{ "x": 1, "y": 2 }, { "x": 2, "y": 4 }] },
      "encoding": { "x": { "field": "x", "type": "quantitative" },
                    "y": { "field": "y", "type": "quantitative" } } }
  </script>
</molcrafts-chart>
```

Figure editing, selection, property inspectors and undo are outside this
package and belong to the application that owns the figure.

## License

`@molcrafts/ui-vega-lite` is distributed under the
[BSD 3-Clause License](LICENSE). The notices of Vega, Vega-Lite and the
bundled Fluent icons are in [NOTICE.md](NOTICE.md) and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
