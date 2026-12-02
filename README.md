# MolCrafts UI

Scientific rendering and Fluent host integrations for MolCrafts products. The four MIT packages in this workspace share version `0.2.0-alpha.0`.

| Package | Public entries |
| --- | --- |
| [@molcrafts/ui](packages/ui/README.md) | `/preview` mounts an embedded viewer header or notice. `/react-error` and `/native-error` render the error bar in React and native hosts. `/shadow` carries the host theme, styles, portals and focus into a shadow root. |
| [@molcrafts/ui-vega](packages/vega/README.md) | The root exports the React Vega viewer. `/view` mounts a framework-independent Vega view. `/preset` prepares publication figures. |
| [@molcrafts/ui-vega-lite](packages/vega-lite/README.md) | The root compiles Vega-Lite and reuses the Vega viewer. `/element` registers a chart element. `/browser.js` registers it when loaded on a page. |
| [@molcrafts/ui-conformance](packages/conformance/README.md) | The Node API and `molcrafts-ui-conformance` command check a UI source tree against the documented Fluent choices and engineering contracts. |

Products import controls from Microsoft Fluent UI and choose the integrations their screens use. The private Storybook demonstrates the public entries under light and dark Fluent themes. The private consumer fixture builds from the packages and exercises the charts and embedded preview in Chromium.

Use Node 24+ and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`, then `pnpm storybook` to explore the examples. Repository validation and local release preparation are documented in the [development instructions](AGENTS.md) and [release guide](docs/releasing.md). See [MolCrafts choices within Fluent UI](docs/design-constitution.md) for design decisions and the [refactor specification](docs/fluent-ui-refactor-spec.md) for the public boundary.
