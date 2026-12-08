---
mol_project:
  name: molcrafts-ui
  language: typescript
  stage: experimental
  specs_path: .claude/specs/
  build:
    install: "pnpm install --frozen-lockfile"
    check: "pnpm typecheck"
    test: "pnpm build:packages && pnpm verify:packages"
  doc:
    style: google
---

# MolCrafts UI

Read [AGENTS.md](AGENTS.md) for repository rules, validation commands and CI conventions. The [design record](docs/design-constitution.md) applies Fluent guidance. The [refactor specification](docs/fluent-ui-refactor-spec.md) defines the three published scientific integration and host packages and the private conformance checker. Common controls come from Fluent. Product teams own feature UI and validate their migrations.

Local release preparation uses the [release guide](docs/releasing.md). Publishing and external changes require separate authorization.
