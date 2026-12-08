# Version records

Run `pnpm changeset` for a public API or distribution change. A fixed group versions the three published packages together. The root, Storybook, the fixture and the conformance checker are private. The pre directory records changes from earlier prereleases.

`pnpm release:status` inspects pending changes. `pnpm release:version` modifies manifests and changelogs for release versioning. The [release guide](../docs/releasing.md) describes rehearsal, artifact checks and authorization.
