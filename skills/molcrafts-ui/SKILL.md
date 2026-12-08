---
name: molcrafts-ui
description: Develop and verify MolCrafts scientific rendering and Fluent host integrations.
---

# MolCrafts UI

Read the [repository rules](../../AGENTS.md), [MolCrafts choices within Fluent UI](../../docs/design-constitution.md) and [public boundary](../../docs/fluent-ui-refactor-spec.md). Choose the preview, shadow, React or native error, Vega, Vega-Lite or conformance entry from the [capabilities list](../../README.md#capabilities). Product controls come directly from Fluent.

Read the package types and README and open its integration example with `pnpm storybook`. Verify both themes and the keyboard, overlay, scientific encoding and export contracts the change touches. Use one story file or iframe per visual critique. A full sidebar pass requires an explicit request.

Run `pnpm typecheck` and `pnpm verify:packages` for package changes. Use the consumer and Storybook browser suites for host behavior. Run the packed-consumer check for distribution changes. Release preparation, gzip budget updates and product acceptance are described in the [release guide](../../docs/releasing.md).
