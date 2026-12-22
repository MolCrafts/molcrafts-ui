# Fluent UI specification

MolCrafts applications import common controls from Microsoft Fluent UI. Product views compose those controls directly. This repository supplies scientific rendering and host integrations. **It has zero public MolCrafts general-purpose controls and zero MolCrafts aliases for Fluent design tokens.**

The [MolCrafts choices within Fluent UI](design-constitution.md) record upstream guidance, owner decisions and scientific requirements. This specification owns the implementation contracts. Product tests cite their stable identifiers.

## 1. Select the upstream version

**C1.2, C1.4.** Resolve the npm `latest` dist-tag for each directly used official package when starting the implementation. Record the resolved versions in the change and commit the lockfile. A clean CI install uses that lockfile. Use stable public package entry points, including the native per-element define and theme entries. Honor the package manager's release-age cooldown: where `latest` is younger than the cooldown, take the newest version that satisfies it and add no exclusion for a Fluent package.

An upgrade is its own change. It re-runs the browser checks of the constitution in the repository that upgrades. Preparing a release may take patch and minor releases this way. A new major of a Fluent package is never taken during release preparation. It is scheduled as a separate change with full acceptance.

| Package | npm `latest` verified on 2026-11-30 | Consumer |
| --- | --- | --- |
| `@fluentui/react-components` | 9.75.3 | React controls, `FluentProvider`, themes, `tokens`, styling |
| `@fluentui/react-icons` | 2.0.347 | Official React icons |
| `@fluentui/web-components` | 3.2.5 | Native hosts that use common controls |
| `@fluentui/tokens` | 1.0.0-alpha.25 | Framework-independent theme values where needed |
| `@griffel/shadow-dom` | 0.2.19 | Style renderer for a React root inside a shadow root (embedded preview) |
| `dockview-react` | 8.11.1 | Panes of document tabs in the workspace (§4) |

**C6.1.** Use the official React icons in React and Microsoft’s SVG icons in native hosts.

The tokens package’s official `latest` itself carries an alpha suffix. The native package depends on that line, and React Components consumes it through `@fluentui/react-theme` (observed `latest` 9.2.3). React views import tokens from the React Components entry.  Hosts and shared React integrations must resolve the same Fluent provider context: a shared React integration declares `@fluentui/react-components` and `@fluentui/react-icons` as peer dependencies, and the host installs them. [Microsoft setup](https://fluent2.microsoft.design/get-started/develop) · [React package metadata](https://registry.npmjs.org/@fluentui/react-components/latest) · [Icons](https://registry.npmjs.org/@fluentui/react-icons/latest) · [Web Components](https://registry.npmjs.org/@fluentui/web-components/latest) · [Tokens](https://registry.npmjs.org/@fluentui/tokens/latest)

## 2. Public boundary

| Entry | Contract |
| --- | --- |
| `@molcrafts/ui/preview` | Keep the imperative embedded-viewer integration. Its public work is mounting, updating, theming and destroying a preview in the supplied host. Toolbar, menu and notice are private Fluent compositions. |
| `@molcrafts/ui/react-error` | `ErrorBar` for React product surfaces, including the preview notice and chart viewers. Its only UI dependencies are the host’s Fluent React controls and icons. |
| `@molcrafts/ui/native-error` | Native error composition for a document or shadow root. It carries its styles, registers the Fluent elements it uses and has no React or chart-engine imports. |
| `@molcrafts/ui/shadow` | `FluentShadowRoot`, the host integration that runs Fluent inside a shadow root: theme variables on `:host`, Griffel in the root, portals inside it, shadow-aware focus, and focus return when an overlay closes. The preview uses it, and MolVis uses it for its notebook embed. |
| `@molcrafts/ui/workspace` | `Workspace`, the document editing host of §4: open documents as tabs in panes the user splits, resizes and rearranges, Dockview owning the arrangement and the host its documents. It carries Dockview's base stylesheet and renders it with itself, so it works in a document and in a shadow root. |
| Vega and Vega-Lite packages | View/export lifecycle, scientific encodings and the chart element. Interface colors are read from the Fluent theme around the chart. Publication presets stay with the chart engine. Entry points are optional, so an HTML chart host loads only its required engines. Their own markup is styled with Griffel and tokens, and they need no stylesheet from the host. |
| `@molcrafts/ui-conformance` | A Node command that checks a UI source tree against the static clauses of the constitution. Every MolCrafts UI repository runs it in its local hooks and CI from a molcrafts-ui checkout. A private development tool, never published to npm (decided 2026-12-08). |

**C1.3, C1.5.** The retired module list in the conformance command applies to imports, dependencies, TypeScript paths and build or test aliases. Declare each specialist UI library with its purpose.

A product may have a private component for a task. Its interface takes product data and operations such as a cell ID and a run callback. The product imports its buttons, fields, menus and status indicators from Fluent.

Each product owns its copy of numeric draft and commit timing, status normalization, the file-tree model and playback speed steps. This duplication is intended. Constitution clause C10.3 states when such behavior may move to a shared package.

Exports carry no deprecated aliases, forwarding entries or prop translators.

## 3. Design from the task

| User task | Target experience |
| --- | --- |
| Change settings or workflow parameters | Arrange Fluent `Field` and its validation message with `Select`, `Switch`, `Input` or `SpinButton`. Use labelled minimum and maximum inputs for a range. Show the resolved automatic value in the empty input. Keep type conversion, units and commit timing in the feature. A short settings page can use sections and headings. Add `Nav` only when there are destinations to navigate. |
| Navigate a workspace and inspect a node | Compose `Nav` or `Tree` for navigation, a heading and `Accordion` or sections for details, and `Toolbar` for actions. Use `Table` for records or `DataGrid` where users actually navigate/select cells or rows. Render units and identifiers as content. |
| Read job status or recover from failure | Use `Badge` with a status label, `ProgressBar` for measured completion, `Spinner` for ongoing work and `MessageBar` for failure as specified in C7.4. A segmented scientific/status distribution may remain a chart with accessible counts. |
| Choose commands, tabs or files | Use a Fluent `Menu` for a short action list, `Combobox` for a searchable picker, `TabList` for alternate views and `Tree` for files. Put advanced command ranking and shortcuts in the app that uses them. A top sheet may become a `Dialog` or supported `Drawer` placement. |
| Play a trajectory, run a notebook or view an embedded result | Compose a Fluent toolbar from buttons and a speed selector, use a slider for the frame, a badge for kernel state and a labelled log for output. Each feature owns the actual operations. The embedded preview uses the same Fluent controls inside its host. |
| View tool activity, metadata or empty content | Use a disclosure, readable code/keyboard markup, text and one applicable action. Use Fluent `Skeleton` for the part of a view that is loading. |

Approval compares the built screen with the owner-approved frame under C11.1. Verify the user task, keyboard and focus behavior, accessibility and scientific result.

### Numeric and color values

For numeric values, React provides SpinButton for stepping and numeric Input for direct entry. In a native host use fluent-text-input with decimal inputmode, a unit in the end slot and product parsing and validation of the complete value before commit. For color, React provides ColorPicker with labeled ColorArea and hue ColorSlider. The pinned native library provides a text input for entering and validating a hexadecimal RGB value. [Fluent spin button](https://fluent2.microsoft.design/components/web/react/core/spin/usage) · [color-picker stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-color-picker/stories/src) · [Fluent Web Components](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/web-components/src) · [Native fixture](../tests/consumer/app/src/native-fields.ts) · [Browser verification and upstream probes](../tests/consumer/field-appearance.spec.ts)

## 4. Panels and docking

1. **Fixed regions.** Use CSS grid/flex with semantic navigation, main and complementary regions. Use a Fluent `OverlayDrawer` for temporary inspection. The desktop CI workbench can own its header, breadcrumb and bottom log as a page layout.
2. **Adjustable split.** Where users resize neighboring regions, import `Group`, `Panel` and `Separator` directly from `react-resizable-panels`. Use explicit size units, upstream constraints and persistence, and Fluent stroke/focus tokens. A single free edge in an existing grid may use the separate Fluent Contrib resize hook. Prefer one resizing mechanism per layout.
3. **MolVis bottom panel.** A named icon-only toolbar action opens/closes the panel and restores its last open size. Keep the separator keyboard-operable and the canvas usable. Changing tabs or resizing must retain plugin state.
4. **Document editing.** Use Fluent tabs for selecting a document. Where users need simultaneous editors and cross-pane movement, use `@molcrafts/ui/workspace`. Two products need it — MolVis shows its 2D sketch beside its 3D stage, and Molab its editors side by side — so the Dockview integration is shared once (C10.3) instead of written at each host. Dockview owns the layout; the host owns documents, their content, dirty state and close decisions. A document stays mounted while hidden behind another tab. A tab carries the document's icon, tooltip and an italic preview state, a preview takes the place of the document it replaces, and a document's commands render at the end of its pane's tab strip while it is in front. Only user actions report the document in front back to the host. Ctrl+Shift+Arrow moves the active document to the adjacent pane, opening one when needed. Provide sensible focus after close. Docking cost, measured in that entry point: 113 KB gzip, almost all of it Dockview.

Product acceptance includes pointer dragging, keyboard operation and editing across a split. [Dockview model](https://dockview.dev/docs/core/overview/)

## 5. Theme and styling contract

- **C2.2.** A React host selects an official light/dark theme with `FluentProvider`. Use the family teal ramp and dark mappings in C2.7 for all products. Each product owns its theme module. Select documented Fluent component sizes for the task.
- **C3.1–C3.4.** Private React views use Fluent components, slots, typography and official semantic tokens such as `tokens.colorNeutralBackground1` and `tokens.spacingHorizontalM`. Griffel is the one styling system for React in this repository and in every product: `makeStyles` and `mergeClasses` from `@fluentui/react-components`. A plain CSS file remains only for a non-React host, a specialist library's theming interface and the product-owned document base. Under C3.2 and C3.7 that base includes a low-specificity semantic element reset and reads official Fluent variables. The document and root provider share the same active theme. Assign theme values through the theme API. Keep scientific colors in declared data modules. The product consumes the official token variables directly without an alias layer. CSS grid proportions, chart scales and viewer geometry remain local to the feature.
- Fluent type tokens are fixed pixel values, so a root font-size percentage does not scale a Fluent interface. A product that offers a text-size preference derives its theme from the official one by scaling the font-size and line-height tokens, and passes the result to `FluentProvider`. Control heights keep their documented sizes. Molab is the one current consumer and owns that function.
- **C2.4, C2.5.** Portaled overlays inherit the active host theme. `FluentProvider` writes its theme variables to the document head, where they do not reach a shadow tree. An embedded preview therefore adopts a style sheet in its shadow root that applies Fluent’s public `createCSSRuleFromTheme(":host", theme)` and the local C3.7 base, renders Griffel through `@griffel/shadow-dom`, and gives Fluent portals a mount node inside the same root. Native hosts register elements once on the client and apply their theme with the public setTheme API. Verify a dark embed inside a light page, while a menu is open, and that destroying the embed cleans up its roots and portals.
- Apply Fluent tokens to UI surrounding charts. Scientific series colors, units, domain thresholds and export presets retain their documented meaning. Check a known data/spec fixture and its export when changing chart themes.

**Document implementation (C3.2, C3.7).** Each product owns the reset for list markers and indents, fieldset borders, definition-list indents, heading typography and margins, and paragraph margins in its plain document stylesheet. Use zero-specificity `:where(...)` element selectors so component and composition styles take precedence. Set the body's font, color and background from the official Fluent variables. In React, the document owner passes the same theme object to its root `FluentProvider` and to Fluent's public `createCSSRuleFromTheme("body", theme)`. Install the generated rule in the owning document on mount, replace it when that state changes, and remove it on unmount. This gives the body access to theme values even when the provider is its descendant. Native Fluent documents use the same CSS and apply the selected theme at the document root with public `setTheme` (C2.5).

An iframe or webview that owns a document applies the rule to its own body. An embed sharing somebody else's document uses its own mount selector in the generated theme rule and scopes the base and reset selectors to that mount. In React, give `PortalMountNodeProvider` a node inside that themed mount. Document-wide Fluent portals use their opening provider's default portal styling. A managed shadow tree uses `:host` and a private stylesheet in that tree. Nested providers keep their own portal theme (C2.4). The [consumer fixture](../tests/consumer/app/src/charts.tsx), its [theme installation](../tests/consumer/app/src/document-theme.ts) and its [document CSS](../tests/consumer/app/src/document.css) are the reference implementation.

## 6. Delivery and acceptance

Acceptance is stated against [constitution](design-constitution.md) clauses. A change closes on three kinds of evidence: the static conformance command reports zero findings, the browser checks for the clauses it touches pass, and the product task works from its normal entry point.

Products install the packaged integrations and use direct Fluent imports. Each UI root passes static conformance.
