# Local release preparation

The four publishable BSD-3-Clause packages share version `0.2.0-alpha.0` and the Changesets fixed group. The workspace, Storybook and the consumer fixture are private. The release plan lists packages in installation and publication order. [Release plan](../release/plan.json)

| Package | Distributed surface |
| --- | --- |
| `@molcrafts/ui` | `./preview`, `./shadow`, `./react-error`, `./native-error` |
| `@molcrafts/ui-vega` | Root viewer, `./view`, `./preset` |
| `@molcrafts/ui-vega-lite` | Root compiler and viewer, `./element`, `./browser.js` with its sibling chunks |
| `@molcrafts/ui-conformance` | Root Node API and the `molcrafts-ui-conformance` executable |

## Rehearsal

Use Node 24+ and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`, then `pnpm prepare:release`. This local command rebuilds the distributions and third-party notices, checks the public boundary and gzip budgets, runs conformance, checks the planned version and Changesets fixed group, and audits real archives. A separate temporary consumer installs all four tarballs, typechecks, builds with Rsbuild and runs the installed conformance command. `pnpm verify:consumer-tarball` repeats that installation against the checksummed archives. After installing Playwright Chromium, run `pnpm verify:react18-tarball` to install the UI archive with npm, validate its installed peer tree, check its React 18 declarations, and exercise the React entries in a plug-in that receives React from its host. The chart viewers require React 19 for their public DOM ref contract.

The rehearsal writes the archives and `SHA256SUMS` in `release-artifacts/packages/`. Run `sha256sum -c SHA256SUMS` there before distributing. The report in `release-artifacts/packages/report.json` records the file lists, dependency versions, checksums, commit and dirty-worktree state. For a validated, committed producer, `node scripts/export-consumer-artifacts.mjs <directory>` exports the archives, checksums and commit provenance. Only the consuming products can verify their cutovers.

The package gate measures minified ESM with all lazy dependencies included, gzip level 9, React, ReactDOM and Fluent peers external. All measurements use browser resolution. The Node-only conformance API and CLI also externalize Node built-ins. An entry may grow up to 5% above its recorded size. Review a deliberate budget change by running `pnpm verify:packages --update-size-budget` after building, then reviewing the [size record](../release/size-budget.json).

## Release controls

Record public changes in a changeset. Changesets generates the package changelogs when it consumes pending changes. Run `pnpm release:status` to inspect Changesets status. `pnpm release:version` modifies versions and changelogs and is reserved for versioning work.

A separately authorized release operator verifies the product migrations, publisher access, exact commit, version and channel. The existing tagged-release workflow guards the tag on master, audits the build, and publishes the audited files in plan order with provenance. Local preparation creates neither tags nor external releases. See the [release workflow](../.github/workflows/release.yml).
