# MolCrafts UI repository rules

Use [MolCrafts choices within Fluent UI](docs/design-constitution.md) and [refactor specification](docs/fluent-ui-refactor-spec.md). User instructions take precedence. The repository uses BSD-3-Clause. Publishing, creating release tags or releases, enabling automatic publishing, and renaming external resources require an explicit request. Read the [release guide](docs/releasing.md) before release work.

## Architecture and design

- Use the pnpm workspace, TypeScript, React, Rslib for packages and Rsbuild for apps and Storybook. The three published packages, their public entries and the private conformance checker are listed under [Capabilities in the README](README.md#capabilities).
- Products import common controls, official themes, icons and Griffel styling APIs from Microsoft. Pin direct Fluent dependencies as the specification describes and preserve host peer resolution. Product teams own their private feature compositions and specialist interactions.
- Keep the embedded preview's imperative lifecycle and the shadow host's styles, portals and keyboard focus in their root. Register native chart elements on the client. Chart engines are optional. The Lite compiler reuses the Vega viewer. See [chart architecture](docs/chart-architecture.md).
- Check the existing implementation, public types and story before editing. Document behavior, keyboard and lifecycle contracts, and public extension points. Use documented Fluent sizes and spacing, the sans stack for numeric readings, and monospace for code, paths and identifiers. Icon-only actions need accessible names and visible help.
- Give every public entry an integration story under the host Fluent theme. Review one story file or iframe per Impeccable critique or audit. Bare Impeccable recommends commands for its target. Polish reuses the target snapshot until its bytes change. Walk the full sidebar only on explicit request.
- Keep the breaking package boundary. Product migrations belong in product PRs. Record verification at the product's normal entry point separately from fixture results.

## Validation

Use Node 24+, pnpm 11.25.0 and Playwright Chromium.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm verify:packages
pnpm verify:chart-boundaries
pnpm test:charts
pnpm test:ui
pnpm build:consumer
MOLCRAFTS_TEST_PORT=46011 pnpm test:consumer
pnpm build:storybook
MOLCRAFTS_STORYBOOK_PORT=46012 pnpm test:storybook
pnpm verify:consumer-tarball
pnpm verify:react18-tarball
pnpm release:status
pnpm prepare:release
```

Typecheck builds the packages. Package verification audits built archives, entry graphs, gzip budgets, stories, the five conformance configurations and conformance tests. Run the latter independently with `pnpm verify:conformance`. Budget updates require the explicit `--update-size-budget` flag on `pnpm verify:packages`.

The local MolCrafts hooks run workflow checks and typecheck at pre-commit and package verification at pre-push. CI checks generated license notices, the package and chart boundaries, release rehearsal and the consumer and Storybook browser suites. Keep shared molcrafts-ci actions pinned together. Documentation-only changes need link, consistency and diff checks.
