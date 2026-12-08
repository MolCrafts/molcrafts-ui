# Scientific chart integrations

A React host provides the Fluent theme. `@molcrafts/ui-vega` owns the Vega View lifecycle, resolved axis and label colors, resize, signal and data updates, tooltips and export. A spec or spec factory supplies the scientific encoding. `@molcrafts/ui-vega-lite` compiles a Vega-Lite specification and passes the Vega result to that viewer. Hosts load the engine at a route or component boundary. The native Vega fixture verifies that its bundle excludes the compiler.

The React viewer and embedded preview both import the shared `ErrorBar` composition from the React error entry, `@molcrafts/ui/react-error`. The chart element imports `createNativeErrorBar` from `@molcrafts/ui/native-error`, the same entry a native host uses directly.

The runtime's `/preset` entry prepares a publication spec from the MolPlot scienceplots snapshot. Its `/view` entry mounts the compiled figure without React. The compiler package's `/element` entry registers the HTML chart on request. Loading `/browser.js` registers it for a static page. Deploy the sibling JavaScript chunks with the browser entry. Product data, editor interactions, selection and undo remain with the owning application.

Consult the [runtime contract](../packages/vega/README.md), [compiler and element contract](../packages/vega-lite/README.md) and [consumer browser tests](../tests/consumer/charts.spec.ts). The local release process produces checksummed artifacts for product installation. [Release guide](releasing.md)
