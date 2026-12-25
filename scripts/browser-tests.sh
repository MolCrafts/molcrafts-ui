#!/usr/bin/env bash
# The browser suites on the built packages (`pnpm build:packages`). Their reports
# are merged into .ci-out/junit.xml, also when a suite fails.
set -euo pipefail
cd "$(dirname "$0")/.."

reports="$PWD/.ci-out/junit"
rm -rf "$reports" .ci-out/junit.xml
mkdir -p "$reports"
trap 'node scripts/merge-junit.mjs .ci-out/junit.xml "$reports/consumer.xml" "$reports/storybook.xml"' EXIT

pnpm verify:react18-tarball

# The fixture and Storybook alone: `pnpm build:consumer` and `pnpm
# build:storybook` would build every package again.
pnpm --filter @molcrafts/consumer-fixture build
PLAYWRIGHT_JUNIT_OUTPUT_NAME="$reports/consumer.xml" pnpm test:consumer --reporter=list,junit
pnpm --filter @molcrafts/storybook build
PLAYWRIGHT_JUNIT_OUTPUT_NAME="$reports/storybook.xml" pnpm test:storybook --reporter=list,junit
