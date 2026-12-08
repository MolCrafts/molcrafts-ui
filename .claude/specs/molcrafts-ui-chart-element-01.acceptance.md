# Native chart acceptance

- C10.1 and C10.2 cover package exports and optional engine loading. [Package audit](../../scripts/verify-packages.mjs)
- C9.1 and C9.3 cover registration, sizing, accessible naming, figure updates and replacement of invalid or empty data. [Consumer browser test](../../tests/consumer/element.spec.ts)
- The publication preparation tests check author encodings and disabled zoom bindings. [Preset tests](../../packages/vega/tests/scienceplots.test.mjs)
- Storybook exercises explicit registration and the standalone browser bundle in both themes with an accessible data summary. [Element stories](../../apps/storybook/src/charts/element.stories.tsx)
