# Native chart element

Register `molcrafts-chart` with the Vega-Lite package's client-side `/element` entry or load its `/browser.js` entry. The element renders its child `script[type="application/json"]` as an official Vega-Lite specification. Updating that script redraws the figure.

CSS controls the host dimensions. In an auto-height container, `aspect` selects the width-to-height ratio and defaults to 4:3. `label` names the figure. `label-hidden` omits the chart title while retaining the accessible name. The host supplies a readable summary or table.

The publication surface and ink stay fixed in both host color modes (C9.1). `preset` selects a [publication preset](molcrafts-ui-preset-theme-01.md). `interactive="false"` disables scale bindings. The element owns the Vega view, its observers and status announcements throughout its connected lifetime.
