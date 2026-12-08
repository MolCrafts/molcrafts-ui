# @molcrafts/ui-conformance

Checks a UI source tree against the static clauses of the
[MolCrafts choices within Fluent UI](../../docs/design-constitution.md). It reads the official token names from the Fluent packages
installed for the checked tree, so the list always matches the version in use.

A development tool, not published to npm. Run it from a molcrafts-ui checkout
(after `pnpm install` there), for example from a product beside it:

```sh
node ../molcrafts-ui/packages/conformance/src/cli.mjs [ui-conformance.json ...]
```

Inside this workspace, `pnpm exec molcrafts-ui-conformance` runs the same command.

The Node API exports `check(configPath)`, which returns a promise for `{ findings }`. Each finding contains `rule`, `file`, `line` and `message`.

Without arguments the command reads `./ui-conformance.json`. It prints the location and clause of every finding and exits with status 1 if any occur.

## Configuration

`ui-conformance.json` sits beside the `package.json` of one UI root.

```json
{
  "host": "react",
  "roots": ["src"],
  "libraries": { "react-resizable-panels": "viewer and bottom panel split" },
  "plainCss": { "src/styles/host.css": "document-level rules for the embed host" },
  "foreignProperties": { "--dv-": "Dockview theme variables" },
  "brand": "src/theme/brand.ts",
  "scientificColor": { "src/lib/elements.ts": "CPK element colors" },
  "ignore": ["src/api/generated/**"]
}
```

| Field | Meaning |
| --- | --- |
| `host` | `react` or `native`. Decides which Fluent package the manifest must declare and whether plain CSS needs a declaration. |
| `roots` | Source directories, relative to the file. Tests, stories and declaration files are skipped. |
| `includeStories` | Set to true for a Storybook UI root whose stories are the application. |
| `libraries` | Specialist interface libraries the tree uses, each with its reason (C1.5). |
| `plainCss` | Plain CSS files of a React host, each with its reason, including its document base and semantic element reset (C3.2). |
| `foreignProperties` | Custom-property prefixes that belong to a declared library's theming interface. |
| `scientificColor` | Files or globs that hold scientific color data (C3.4). |
| `brand` | The file containing the single sixteen-step numeric-keyed literal MolCrafts teal ramp (C2.7) passed to `createLightTheme` and `createDarkTheme` (C2.2). |
| `ignore` | Additional globs to skip, for generated sources. |

## Rules

| Clause | Finding |
| --- | --- |
| C1.1 | A plain product form control, a control library other than Fluent, or a host whose manifest omits Fluent |
| C1.2 | A Fluent import that is not a public entry point |
| C1.3 | A retired module in an import, a manifest, stylesheet directive, TypeScript path or bundler/test alias |
| C1.4 | A Fluent or Griffel dependency that is not an exact version; no lockfile |
| C1.5 | A specialist interface library that is not declared |
| C2.2 | An assignment to an official token variable |
| C2.7 | Theme construction without a declared brand file, a missing or different ramp, or a stock theme applied directly to a provider or native setTheme |
| C3.1 | Utility-class strings; a styling system other than Griffel through Fluent |
| C3.2 | An undeclared plain CSS file in a React host |
| C3.3 | A product alias of an official token |
| C3.4 | A raw color outside declared scientific data |
| C5.1 | A Fluent field omits its required underline, filled appearance (multi-line) or transparent (native dropdown) appearance. |
| C5.8 | A locally composed icon-only Fluent button or tab missing its tooltip or accessible name. Spread props, custom triggers and dynamic children require browser verification, including shortcut text and hover/focus behavior. |
| C6.1 | An icon set other than the official Fluent icons |

C1.1 and C5.1 check JSX, parsed HTML, local HTML templates and DOM construction. A Fluent command may open a detached browser file or directory picker. C1.1 accepts local file inputs configured by properties or attributes, including change and cancel handlers. Appending the input, returning it or passing it to another function produces a finding. A native option inside Fluent Select is part of that control. Test the rendered appearance for opaque spreads, runtime templates and elements configured in another module. Browser checks cover placeholder and value text on filled surfaces, keyboard focus, validation, disabled state, numeric parsing, color selection and units.

C3.7 is verified in the browser. Measure the document base, bare semantic elements and portal content in both themes.

C1.3 also checks JSONC TypeScript configurations and their in-root project references and inherited files. It parses static alias keys and targets in build and test configurations without executing project code. A finding that is
wrong for a legitimate reason is resolved by restructuring the code or by a
declared entry with its reason, never by a per-line exemption.
