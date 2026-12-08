# MolCrafts choices within Fluent UI

Version 3.2, 2026-12-02. Applies to MolAb, MolVis, MolPlot, the MolCrafts CI site and their host integrations.

[Fluent 2](https://fluent2.microsoft.design/) and the documented behavior, appearances, sizes and tokens of the pinned official components are the sole design authority. When this record conflicts with Fluent, correct the record. An owner choice selects a supported use for MolCrafts.

**F** applies cited Fluent guidance. **O** records a dated owner choice within Fluent. **X** covers scientific rendering or repository verification outside Fluent’s scope. **E** points to an engineering requirement owned by the [refactor specification](fluent-ui-refactor-spec.md). Identifiers stay stable for product tests.

The owner’s approved frames are on the **Design draft (target, not built yet)** page in each product’s Figma file. Clause citations link directly to the named frames.

[MolVis](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=43-2) (workbench and Sketch) · [MolAb](https://www.figma.com/design/XwjcgsX5WshSvnS5OJc39O?node-id=35-2) · [MolPlot](https://www.figma.com/design/Y14hsbH5u7FnvQq7s5Erg2?node-id=63-2) · [MolCrafts CI](https://www.figma.com/design/qLSqjudrPjlT6XgpE9gLym?node-id=53-2)

## 1. Source of controls

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C1.1 | F | Use the official control for a product input, choice or command. Plain HTML input, select, textarea and button elements exposed as product controls are findings. A file picker opened by a Fluent command is a browser service. | [Fluent for React and Web Components](https://fluent2.microsoft.design/get-started/develop) · [Input](https://fluent2.microsoft.design/components/web/react/core/input/usage) · [Button](https://fluent2.microsoft.design/components/web/react/core/button/usage) | static, browser |
| C1.2 | E | Public package imports. | [Specification §1](fluent-ui-refactor-spec.md#1-select-the-upstream-version) | static |
| C1.3 | E | Retired module boundary, including aliases. | [Specification §2](fluent-ui-refactor-spec.md#2-public-boundary-after-cutover) | static |
| C1.4 | E | Exact direct dependencies and host peer resolution. | [Specification §1](fluent-ui-refactor-spec.md#1-select-the-upstream-version) | static |
| C1.5 | E | Declared specialist integrations. | [Specification §2](fluent-ui-refactor-spec.md#2-public-boundary-after-cutover) | static |

## 2. Theme

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C2.1 | F | FluentProvider theme selection. | [provider stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-provider/stories/src) | browser |
| C2.2 | E | Theme construction and official variables. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | static |
| C2.3 | O | Offer Theme in the application bar with System, Light and Dark. System follows the live preference. A settings control edits the same state. | Owner, 2026-12-01 · three-way Theme · [Settings - Appearance](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=113-2) · [provider stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-provider/stories/src) | browser |
| C2.4 | E | Shadow styles, portals, focus and disposal. | [Specification §2](fluent-ui-refactor-spec.md#2-public-boundary-after-cutover) | browser |
| C2.5 | E | Native theme and client registration. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | browser |
| C2.6 | F | Preserve control identification and keyboard operation in forced colors. | [Pinned forced-colors styles](https://github.com/microsoft/fluentui/blob/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-button/library/src/components/Button/useButtonStyles.styles.ts) | browser |
| C2.7 | O | Use the sixteen-step teal ramp below for the product brand, through Fluent’s theme factories. Test the resulting brand text, links, fills and indicators in light and dark. | Owner, 2026-12-01 · one family accent · [Color](https://fluent2.microsoft.design/color) | static, browser |

| Step | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 | 100 | 110 | 120 | 130 | 140 | 150 | 160 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Teal | #021213 | #042124 | #053235 | #074548 | #095457 | #0a5f62 | #0b696d | #0d7377 | #16858a | #22979a | #3aa9aa | #5cbab9 | #79cecb | #8ce0db | #b1eeea | #e0f5f4 |

**C2.7 · O, theme construction.** Use Fluent’s `createLightTheme` and `createDarkTheme` with that ramp. In dark mode set `colorBrandForeground1` to 120 and `colorBrandForeground2` to 130 (hover 140, pressed 110). Set `colorBrandForegroundLink` to 120 (hover 140, pressed 110, selected 120). Use `colorNeutralForegroundOnBrand` on brand fills, `colorCompoundBrandStroke` for selection and the Fluent two-stroke focus outline with `colorStrokeFocus2` against the surface.

## 3. Styling

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C3.1 | E | Griffel in React. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | static |
| C3.2 | E | Plain CSS ownership. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | static |
| C3.3 | E | No token-alias layer. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | static |
| C3.4 | E | Theme tokens and declared scientific color data. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | static |
| C3.5 | F | Component styling and public slots. | [Styling components](https://github.com/microsoft/fluentui/blob/6f67915833ad9ddcf03655133dd8d9c9f4806579/apps/public-docsite-v9/src/Concepts/StylingComponents.mdx) | review |
| C3.6 | F | Semantic design tokens. | [Design-tokens](https://fluent2.microsoft.design/design-tokens) | review |
| C3.7 | E | Document, embed and shadow theme scope. | [Specification §5](fluent-ui-refactor-spec.md#5-theme-and-styling-contract) | browser |

## 4. Size, type and density

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C4.1 | F | Component sizes and layout. | [Button](https://fluent2.microsoft.design/components/web/react/core/button/usage) · [Layout](https://fluent2.microsoft.design/layout) | review |
| C4.2 | F | Type ramp, font families and hierarchy. | [Typography](https://fluent2.microsoft.design/typography) | review |
| C4.3 | F | Support enlargement and reflow. Exercise the screen at 200% zoom and with its supported text-size preference. | [Accessibility](https://fluent2.microsoft.design/accessibility) | browser |
| C4.4 | O | Every application and embedded host shows only its product icon at the top left. Give the mark the product name as its accessible name and tooltip. The workbench bar has divided groups of icon commands, optional centered underline search, view toggles, Theme and settings. Use Fluent small controls, spacingHorizontalS padding, spacingHorizontalXS gaps and strokeWidthThin dividers. Compare the remaining geometry, including conditional actions, with the product frame. | Owner, 2026-12-02 (mark); 2026-12-01 (layout) · [Workbench - View, step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=105-2) · [Workbench - Dark, 2560 wide](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=114-2) · [Toolbar](https://fluent2.microsoft.design/components/web/react/core/toolbar/usage) | browser, review |
| C4.6 | O | Match the approved panel and activity rail. Use Body1Strong for panel titles and Caption1Strong for section headings, with counts, units and trailing icon actions in their row. Use the brand stroke for the selected rail action. Take proportions and control sizes from the approved frame. | Owner, 2026-12-01 · [Workbench - View, step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=105-2) · [Workbench - Dark, 2560 wide](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=114-2) · [Design-tokens](https://fluent2.microsoft.design/design-tokens) | browser, review |

## 5. Tasks and controls

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C5.1 | O | Choose underline for single-value fields, including application-bar search. Use the public appearance property of Input, SearchBox, SpinButton, Select, Combobox, Dropdown and fluent-text-input. Native fluent-dropdown uses transparent. For multiple lines use Textarea or fluent-textarea, filled-darker on colorNeutralBackground1 and filled-lighter on colorNeutralBackground2 or 3. Preserve the component’s own border and focus treatment. Give each field a visible label. Put axis prefixes and units inside the field and the resolved automatic value in its placeholder. Keep panels free of instruction paragraphs. | Owner, 2026-12-01 · underlined text fields and minimal copy · [Workbench - View, step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=105-2) · [Compute - Pair distribution, result](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=109-2) · [Workbench - Command palette](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=112-2) · [Sketch - Figure object selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=116-2) · [Pinned Textarea appearances](https://github.com/microsoft/fluentui/blob/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-textarea/stories/src/Textarea/TextareaAppearance.stories.tsx) · [Fluent Web Components](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/web-components/src) | static, browser |
| C5.2 | O | Show established common commands as icons alone, including open, save, export, undo, redo, add, remove, run, close, view and panel toggles, Theme, settings and tool modes. Buttons in the panels MolVis Stage overlays on the canvas use Fluent’s transparent appearance. Keep visible labels on empty-view actions, dialog footers, menu and palette items, and commands without an established icon. | Owner, 2026-12-02 (Stage overlays); 2026-12-01 (commands) · [Workbench - View, step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=105-2) · [Workbench - Dark, 2560 wide](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=114-2) · [Button](https://fluent2.microsoft.design/components/web/react/core/button/usage) | browser, review |
| C5.3 | O | An icon tab strip shows icons alone, with each tab’s name in its tooltip and accessible name. A text tab strip uses the documented text presentation. | Owner, 2026-12-01 · icon tabs · [Workbench - View, step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=105-2) · [Compute - Pair distribution, result](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=109-2) · [Tablist](https://fluent2.microsoft.design/components/web/react/core/tablist/usage) | browser |
| C5.4 | F | Use Nav for navigation, Tree for hierarchy and Breadcrumb for location. | [Nav](https://fluent2.microsoft.design/components/web/react/core/nav/usage) · [Tree](https://fluent2.microsoft.design/components/web/react/core/tree/usage) · [Breadcrumb](https://fluent2.microsoft.design/components/web/react/core/breadcrumb/usage) | review |
| C5.5 | F | Table and interactive DataGrid. | [table stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-table/stories/src) | review |
| C5.6 | F | Choose Badge for status, ProgressBar for progress, Spinner or Skeleton for loading and MessageBar for a contextual message. | [Badge](https://fluent2.microsoft.design/components/web/react/core/badge/usage) · [Spinner](https://fluent2.microsoft.design/components/web/react/core/spinner/usage) · [progress stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-progress/stories/src) · [skeleton stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-skeleton/stories/src) · [message-bar stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-message-bar/stories/src) | browser |
| C5.7 | F | Inspection and decision surfaces. | [Accordion](https://fluent2.microsoft.design/components/web/react/core/accordion/usage) · [Popover](https://fluent2.microsoft.design/components/web/react/core/popover/usage) · [Drawer](https://fluent2.microsoft.design/components/web/react/core/drawer/usage) · [Dialog](https://fluent2.microsoft.design/components/web/react/core/dialog/usage) | review |
| C5.8 | F | Give icon-only controls an accessible name and show the label in a tooltip on hover and keyboard focus. | [Tooltip](https://fluent2.microsoft.design/components/web/react/core/tooltip/usage) · [Button](https://fluent2.microsoft.design/components/web/react/core/button/usage) | static, browser |
| C5.10 | O | Match the approved workbench palette. The centered, underline Search commands field opens the list beneath it. Each row has a command and trailing platform keys. Size the field and list to the approved frame using Fluent small controls and spacing tokens. | Owner, 2026-12-01 · underline search · [Workbench - Command palette](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=112-2) · [Searchbox](https://fluent2.microsoft.design/components/web/react/core/searchbox/usage) | browser, review |

**C5.1 · F, filled fields.** The owner chose the single-line underline. The textarea surface mapping applies Fluent’s filled examples, extended to the intermediate neutral surface. Keep a persistent visible label, a sufficiently contrasting focus indicator, and at least 4.5:1 for placeholder and value text on the actual fill. [Textarea appearances](https://github.com/microsoft/fluentui/blob/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-textarea/stories/src/Textarea/TextareaAppearance.stories.tsx)

**C5.1 · E, host implementation.** See the [numeric and color field contract](fluent-ui-refactor-spec.md#numeric-and-color-values) and its [React and native browser checks](../tests/consumer/field-appearance.spec.ts).

## 6. Icons

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C6.1 | E | Official icon packages. | [Specification §1](fluent-ui-refactor-spec.md#1-select-the-upstream-version) | static |
| C6.2 | F | Regular and filled icon styles. | [Iconography](https://fluent2.microsoft.design/iconography) | review |

## 7. Status

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C7.1 | F | Describe the object’s status with its domain word. Choose the documented Badge appearance, size and semantic color that convey the meaning. Keep the meaning understandable without color. | [Badge](https://fluent2.microsoft.design/components/web/react/core/badge/usage) · [Content-design](https://fluent2.microsoft.design/content-design) | browser, review |
| C7.3 | O | Use one short empty-state line in the content frame with at most one action. For no matches, name the filter and offer to clear it. | Owner, 2026-12-01 · minimal copy · [Workbench - Trajectory, no step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=106-2) · [Workbench - No structure](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=107-2) | browser |
| C7.4 | O | Show a failure once. The first row contains the status icon, one short sentence naming the object and failure, small Details, then Fluent dismiss when applicable. Every host uses one collapsible Fluent Accordion item with its chevron after Details. Opening keeps the first row fixed. The sentence wraps at narrow widths. The second row spans from the sentence’s left edge to the bar’s right padding. Use the bar’s text style for an optional explanation and Caption1 monospace for technical text. Allow selection, wrap unbroken strings and scroll after about eight lines. Use spacingVerticalXS between rows and text blocks, equal top and bottom padding and no empty paragraphs. Keep recovery in its usual application bar or panel and remove stale success claims. | Owner, 2026-12-02 · error presentation · [Accordion](https://fluent2.microsoft.design/components/web/react/core/accordion/usage) · [message-bar stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-message-bar/stories/src) | browser |

## 8. Accessibility and interaction

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C8.1 | X | Scan each catalogued screen and applicable state for WCAG AA in both modes after its content settles. Assert that representative controls and links are present. Resolve incomplete contrast results on the actual rendered content. | [Browser scan](../tests/consumer/axe.ts) · [Accessibility](https://fluent2.microsoft.design/accessibility) | browser |
| C8.2 | F | Provide keyboard operation, visible keyboard focus and field-specific validation. Keep the label visible and the focus indicator distinguishable. Use the field’s invalid and disabled semantics. For native validation, show the correction beside the named field, announce it, and focus the first invalid input. Verify correction allows commit. | [Field](https://fluent2.microsoft.design/components/web/react/core/field/usage) · [Pinned Textarea appearances](https://github.com/microsoft/fluentui/blob/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-textarea/stories/src/Textarea/TextareaAppearance.stories.tsx) · [Accessibility](https://fluent2.microsoft.design/accessibility) | browser |
| C8.3 | F | Use the component’s keyboard and focus behavior, including return to the opener when a dialog closes. | [Dialog](https://fluent2.microsoft.design/components/web/react/core/dialog/usage) · [Menu](https://fluent2.microsoft.design/components/web/react/core/menu/usage) | browser |
| C8.4 | F | Give loading and important status messages an accessible description or announcement appropriate to the component. | [Spinner](https://fluent2.microsoft.design/components/web/react/core/spinner/usage) · [message-bar stories](https://github.com/microsoft/fluentui/tree/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-message-bar/stories/src) | browser |
| C8.5 | F | Respect reduced-motion preferences when composing motion. | [Reduced-motion story](https://github.com/microsoft/fluentui/blob/6f67915833ad9ddcf03655133dd8d9c9f4806579/packages/react-components/react-motion/stories/src/CreatePresenceComponent/CreatePresenceComponentReducedMotion.stories.md) | browser |
| C8.6 | F | Interface copy, casing and action labels. | [Content-design](https://fluent2.microsoft.design/content-design) · [Button](https://fluent2.microsoft.design/components/web/react/core/button/usage) | review |
| C8.7 | O | In the approved command palette, place the active shortcut at the end of the row. Use the user’s platform key names. Show a bound icon command’s shortcut with its name in the tooltip and accessible name. | Owner, 2026-12-01 · [Workbench - Command palette](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=112-2) | browser |

## 9. Scientific surfaces

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C9.1 | X | Keep scientific encodings, units, thresholds and export presets stable across themes. Meaningful marks or identifying outlines reach 3:1 against the plot surface in both modes. Keep contrasting paper and ink for a fixed publication palette. | [Chart architecture](chart-architecture.md) | browser |
| C9.2 | X | Theme scientific chrome, axes, labels and grid from their host or use the ink of the fixed publication surface, including canvas renderers. | [Chart architecture](chart-architecture.md) | browser |
| C9.3 | X | Give the scientific surface an accessible name and a text or table alternative for chart data. | [Chart architecture](chart-architecture.md) | browser |

## 10. The shared repository

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C10.1 | X | Publish only the scientific and host integrations and conformance entries listed in the specification. | [Specification §2](fluent-ui-refactor-spec.md#2-public-boundary-after-cutover) | static |
| C10.2 | X | Keep entries independently loadable and check each recorded gzip budget before release. | [Release guide](releasing.md) | static |
| C10.3 | X | Propose a shared domain model or host integration when at least two real products need it. Each product owns its composition. | [Specification §2](fluent-ui-refactor-spec.md#2-public-boundary-after-cutover) | review |

## 11. Verification

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C11.1 | O | Obtain owner approval of a design frame before implementing a visual change. Compare the built product with that frame at the same state, theme and viewport. Record captures and differences at 1440 × 900 light and 2560 × 1291 dark, including the applicable populated, empty, filtered, failed and overlay states. | Owner, 2026-12-01 · design before code · [MolVis](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=43-2) design draft, including [Workbench - View, step selected](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=105-2) and [Workbench - Dark, 2560 wide](https://www.figma.com/design/SMMWY1G4RMM5hhXOvaEcie?node-id=114-2) | review, browser |

## 12. Amendment

| Clause | Class | Application | Source | Verification |
| --- | --- | --- | --- | --- |
| C12 | X | Amend the clause, source, applicable executable check and dated version together. Follow C11.1 for a visual change. Correct a conflict with upstream guidance here and in the check. | [Specification §6](fluent-ui-refactor-spec.md#6-delivery-and-acceptance) | review |
