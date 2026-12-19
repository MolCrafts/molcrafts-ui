# MolCrafts UI

[![CI](https://img.shields.io/github/actions/workflow/status/MolCrafts/molcrafts-ui/test.yml?label=CI)](https://github.com/MolCrafts/molcrafts-ui/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/@molcrafts/ui?label=npm)](https://www.npmjs.com/package/@molcrafts/ui)
[![License](https://img.shields.io/badge/license-BSD--3--Clause-blue)](LICENSE)

MolCrafts UI is a set of three npm packages shared by the MolCrafts front ends:
a Vega chart viewer, a Vega-Lite compiler with an HTML chart element, and host
integrations for viewers that are embedded in another page. The repository
also holds a static checker for user-interface source trees, a development
tool that products run from a checkout and that is not published. It is written in TypeScript on top of
Microsoft Fluent UI, with `@fluentui/react-components` for React hosts and
`@fluentui/web-components` for native ones. The packages are used as ES modules
in a React application, as a custom element on a static page, and as a Node
command in local hooks and CI.

A shared component library tends to grow into a second design system: its own
buttons, fields, tokens and variants, which every product has to adopt and
which then have to follow the system they wrap. The 0.1 packages of this
repository were built that way. The current design takes Fluent 2 and the
documented behaviour of the official Fluent components as the only design
authority. Products import controls, themes, icons and styling directly from
Microsoft, and this repository keeps only what Fluent does not provide and a
product would otherwise write for itself: the rendering of scientific figures,
the integration that lets Fluent run inside a shadow root or an embedded
viewer, one presentation of errors, and a checker that holds every MolCrafts
front end to the same recorded choices.

The packages are pre-release, at version 0.2.0-alpha.0. The step from 0.1 is a
breaking change, and the products that consume the packages are still
migrating.

## Installing MolCrafts UI

| Package | Requires |
| --- | --- |
| `@molcrafts/ui` | React and React DOM 18 or 19, `@fluentui/react-components` ≥ 9.75.3, `@fluentui/react-icons` ≥ 2.0.347 |
| `@molcrafts/ui-vega` | React and React DOM 19, `@fluentui/react-components` ≥ 9.75.3 |
| `@molcrafts/ui-vega-lite` | React and React DOM 19, `@fluentui/react-components` ≥ 9.75.3 |

The packages are ES modules and are released together under one version
number. The peer dependencies of `@molcrafts/ui` are optional, because its
`native-error` entry uses neither React nor the Fluent React packages.

The npm registry holds the 0.1.0-alpha releases of `@molcrafts/ui`,
`@molcrafts/ui-vega` and `@molcrafts/ui-vega-lite`, whose interface predates
the one described here.
Until 0.2.0 is published, a product takes the packages as tarballs built from
a checkout:

```bash
pnpm prepare:release
node scripts/export-consumer-artifacts.mjs /path/to/product/vendor
```

`pnpm prepare:release` builds and audits the three archives and writes them,
with `SHA256SUMS` and a report of their contents, to
`release-artifacts/packages/`. The export script copies the archives, the
checksums and the commit they were built from into the given directory, and
requires a clean working tree. The [release guide](docs/releasing.md)
describes the procedure.

## Building from source

Node.js 24 or later and pnpm 12.30.1 are required. The browser test suites
additionally need the Chromium build of Playwright.

```bash
git clone https://github.com/MolCrafts/molcrafts-ui.git
cd molcrafts-ui
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test:charts
pnpm test:ui
pnpm verify:packages
```

`pnpm typecheck` builds the three packages before it checks them, and the
later commands read those builds. `pnpm verify:packages` audits the built
archives, their entry graphs and gzip size budgets, and runs the conformance
checks. `pnpm storybook` serves the example of every public entry under the
light and dark Fluent themes. [AGENTS.md](AGENTS.md) lists the remaining
commands, including the consumer-fixture and Storybook browser suites.

## Example

A chart is a Vega-Lite specification passed to a React component. The viewer
takes its interface colours and typography from the Fluent provider of the
host, and `label` is the figure title and its accessible name:

```tsx
import { VegaLiteView, type VegaLiteSpec } from "@molcrafts/ui-vega-lite";

const spec: VegaLiteSpec = {
  data: { values: [{ r: 3.4, g: 0.2 }, { r: 3.7, g: 2.9 }, { r: 4.4, g: 0.8 }] },  mark: "line",
  encoding: {
    x: { field: "r", type: "quantitative", title: "r (Å)" },
    y: { field: "g", type: "quantitative", title: "g(r)" },
  },
};

export function RadialDistribution() {
  return <VegaLiteView label="Radial distribution function" spec={spec} />;
}
```

On a page without React the same specification is the content of a custom
element, here drawn with the `molplot` publication preset:

```html
<script type="module" src="./browser.js"></script>
<molcrafts-chart preset="molplot" aspect="16:10" label="Radial distribution">
  <script type="application/json">
    { "data": { "values": [{ "r": 3.4, "g": 0.2 }, { "r": 3.7, "g": 2.9 }] },
      "mark": "line",
      "encoding": { "x": { "field": "r", "type": "quantitative" },
                    "y": { "field": "g", "type": "quantitative" } } }
  </script>
</molcrafts-chart>
```

A source tree is checked against the recorded Fluent choices by naming its
configuration file; the checker prints one line per finding and exits with
status 1 if there is any. It runs from a molcrafts-ui checkout beside the
product (in CI, a second checkout of this repository), after `pnpm install`
there:

```bash
node ../molcrafts-ui/packages/conformance/src/cli.mjs packages/ui/ui-conformance.json
```

## Capabilities

- Embedded viewers: `@molcrafts/ui`
  - Preview header (`/preview`): `mountPreviewHeader` draws the product mark,
    a title, a one-line reading and a toolbar of button, toggle and menu
    actions in the groups edit, view, inspect and export; read-only mode drops
    the actions that change content
  - Preview notice (`/preview`): `mountPreviewNotice` covers the canvas with
    the loading, empty and error states and hides itself when ready
  - Mount lifecycle: each mount owns a shadow root in the supplied host,
    follows a light or dark theme or the system preference, and has `update`,
    `setTheme` and `destroy`
  - Download names (`/preview`): `previewFileName` derives a file name from a
    figure title
  - Shadow-root host (`/shadow`): `FluentShadowRoot` applies the Fluent theme
    to `:host`, renders Griffel styles into the root, keeps portals inside it,
    enables shadow-aware keyboard focus and returns focus when an overlay
    closes
  - Workspace (`/workspace`): `Workspace` opens the host's documents as tabs
    in panes the user splits, resizes and rearranges by dragging or with
    Ctrl+Shift+Arrow; the host owns the documents, their content and close
    decisions, a hidden document stays mounted, a document can open beside
    another or offer no close action, a tab can carry an icon, a tooltip
    and the italic preview state the next opened document replaces in
    place, a document's commands sit at the end of its pane's tab strip
    (`WorkspaceDocumentActions`), new tabs open after the one in front, only
    the user's own changes of the document in front are reported, the tab
    strips can be hidden for a surface without chrome, and the arrangement
    can be stored and restored
  - Error bars: `ErrorBar` for React (`/react-error`) and
    `createNativeErrorBar` for a document or shadow root (`/native-error`),
    both taking one sentence, an optional explanation, a technical detail
    behind a disclosure and an optional dismiss callback
- Vega charts: `@molcrafts/ui-vega`
  - `VegaView`: React viewer for Vega specifications, given as an object or
    as a function of the host theme
  - Renderers: SVG and canvas
  - Updates: named data sets and signals change the view in place; a new
    specification, renderer or theme replaces it
  - Signal subscriptions, text tooltips, and loading, empty and error states
  - Sizing: width follows the container; height defaults to 240 CSS pixels
  - Export: `VegaViewHandle.exportSVG`
  - `createChartConfig`: axis, legend and title defaults from the Fluent
    theme tokens
  - Framework-independent view (`/view`): `mountVegaSvg`
  - Publication presets (`/preset`): `prepareChartSpec` and
    `scienceplotsConfig` with the presets `molplot` and `molplot-paper`
- Vega-Lite charts: `@molcrafts/ui-vega-lite`
  - `compileVegaLite`: compiles a Vega-Lite specification to Vega, loading the
    compiler on first use
  - `VegaLiteView`: the Vega viewer with a Vega-Lite specification as input
  - Chart element (`/element`): `defineMolcraftsChart` registers
    `<molcrafts-chart>`, which reads a Vega-Lite JSON script and the
    attributes `preset`, `aspect`, `interactive`, `label` and `label-hidden`,
    redraws when the script changes and opens a replacement file through
    `openFile()`
  - Browser bundle (`/browser.js`): registers the element when loaded on a
    static page
- Conformance checking (development tool in `packages/conformance`, not
  published)
  - Interfaces: the command `packages/conformance/src/cli.mjs` and the Node
    function `check(configPath)`
  - Configuration: one `ui-conformance.json` per UI root, for a `react` or a
    `native` host
  - Controls and imports: plain form controls and control libraries other
    than Fluent (C1.1), non-public Fluent imports (C1.2), retired MolCrafts
    modules (C1.3), unpinned Fluent or Griffel versions (C1.4), undeclared
    specialist libraries (C1.5)
  - Theme: assignments to official token variables (C2.2), theme
    construction without the declared brand ramp (C2.7)
  - Styling: utility classes and styling systems other than Griffel (C3.1),
    undeclared plain CSS (C3.2), aliases of official tokens (C3.3), raw
    colours outside declared scientific data (C3.4)
  - Components: field appearances (C5.1), icon-only buttons and tabs without
    a tooltip or accessible name (C5.8), icon sets other than the Fluent icons
    (C6.1)

The chart packages are optional: `@molcrafts/ui` and the conformance checker
depend on no plotting engine, and
`@molcrafts/ui-vega` does not depend on the Vega-Lite compiler.

## Documentation

- Package references for [`@molcrafts/ui`](packages/ui/README.md),
  [`@molcrafts/ui-vega`](packages/vega/README.md),
  [`@molcrafts/ui-vega-lite`](packages/vega-lite/README.md): the contract of
  each public entry
- [Conformance checker](packages/conformance/README.md): its configuration and
  rules
- [MolCrafts choices within Fluent UI](docs/design-constitution.md): the
  numbered clauses that record the design decisions and how each is verified
- [Fluent UI refactor specification](docs/fluent-ui-refactor-spec.md): the
  public boundary of the packages and the migration from the 0.1 design
- [Scientific chart integrations](docs/chart-architecture.md): how the viewer,
  the compiler and the chart element divide the work
- [Fluent UI adoption assessment](docs/fluent-ui-adoption.md): the inventory
  of the earlier component families and the experiments behind the decisions
- [Release guide](docs/releasing.md): the rehearsal, the size budgets and the
  release controls
- [Storybook sources](apps/storybook): one integration story per public entry
- [Issue tracker](https://github.com/MolCrafts/molcrafts-ui/issues)

## Directory organization

- [`packages/ui`](packages/ui): `@molcrafts/ui`, the embedded preview, the
  shadow-root host and the error bars
- [`packages/vega`](packages/vega): `@molcrafts/ui-vega`, the Vega viewer and
  the publication presets
- [`packages/vega-lite`](packages/vega-lite): `@molcrafts/ui-vega-lite`, the
  Vega-Lite compiler, viewer and chart element
- [`packages/conformance`](packages/conformance): the static checker, a
  private development tool
- [`apps/storybook`](apps/storybook): The private Storybook application
- [`tests`](tests): Node unit tests, the consumer fixture application and the
  Playwright suites for the fixture and for Storybook
- [`scripts`](scripts): Package verification, license notices and release
  preparation
- [`release`](release): The release plan and the recorded gzip size budgets
- [`docs`](docs): Design record, specifications and the release guide
- [`skills`](skills): An agent skill for working in this repository
- [`.changeset`](.changeset): Pending change records for the next release

## Contributing

[AGENTS.md](AGENTS.md) holds the repository rules and the validation commands.
A change to a public entry is recorded as a changeset and comes with a story
under the host Fluent theme. Pull requests are opened against the `dev`
branch.

## License

MolCrafts UI is distributed under the [BSD 3-Clause License](LICENSE).
