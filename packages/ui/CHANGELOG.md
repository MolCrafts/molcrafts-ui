# @molcrafts/ui

## 0.2.0-alpha.1

### Minor Changes

- Failures, loading states and chart values use Fluent's own components as they come. `ErrorBar` and `createNativeErrorBar` keep the default layout, type and colors of Fluent's message bar and accordion, and a long diagnostic scrolls from the keyboard. The Vega viewers show Fluent's spinner while loading and Fluent's tooltip for mark values, and `<molcrafts-chart>` shows Fluent's spinner. Workspace tabs close with a Fluent button and mark unsaved changes with a Fluent badge. Tab and preview titles show their full text in a Fluent tooltip instead of the browser's `title`.
- a06a578: Add `@molcrafts/ui/workspace`: `Workspace` opens a host's documents as tabs in panes the user splits, resizes and rearranges (Dockview), for MolVis's 2D sketch beside its 3D stage and Molab's editors.

## 0.2.0-alpha.0

### Minor Changes

- 97d8de2: Chart errors expose their diagnostic through a collapsible Fluent accordion in the React viewers and the chart element. The Details button supports Enter and Space. The Vega viewer and embedded preview use `ErrorBar` from the dedicated `@molcrafts/ui/react-error` entry. The chart element uses the public `createNativeErrorBar` composition from `@molcrafts/ui/native-error`. Native hosts can import it independently of React and plotting engines. Both error bars accept the host’s sentence, an explanation or technical detail or both, and an optional dismiss callback.
- 97d8de2: Remove the UI root barrel, styles.css, utils and workflow entries. Import controls and themes directly from Microsoft Fluent UI. The preview mounts now take (host, optionsOrState, { theme }?) and supply their own shadow-root styles. Hosts can also import FluentShadowRoot from @molcrafts/ui/shadow. The ui-tokens, ui-web-components and unpublished ui-markdown packages are retired. The chart viewers consume the host's Fluent theme. The conformance command checks the surviving imports.
  
  Every conformance finding fails the check. C1.3 covers TypeScript project paths and build and test aliases. The preview exposes its mounts, action contract and filename helper. Unused arc, bar and plot wrappers are removed. The Vega handle exports SVG. Signal and data updates use props, and `onReady` supplies the official View. Publication figures respect explicit author typography. The native chart accepts its specification in a child JSON script, keeps publication ink on light paper and redraws when its content changes.
  
  Constitution 2.4 standardizes teal. C2.7 validates declared ramps. Technical failures move into disclosures. Publication presets no longer take mode or host ink.
  
  Constitution 2.5 makes the preview and chart empty state one message with an optional labeled action. The native chart uses the same composition. Icon commands expose their bound shortcut in their name and tooltip. Conformance checks icon-only Fluent commands and tabs. The 3.0 conformance command checks the owner’s field appearances (C5.1) and detects plain form controls (C1.1) in JSX, HTML templates and DOM construction. It retires product property naming, casing and selector restrictions. Remove the unused product field from conformance configurations. The native chart opens its file picker from a Fluent button. C1.1 recognizes detached browser file and directory pickers, including cancellation handlers.

### Patch Changes

- ddc04e1: Expose the imperative embedded preview with declarative actions, keyboard shortcuts and shadow-root lifecycle. The shadow host restores renderer sheets on effect replay and releases them on root changes and unmount.
  
  The shadow host applies the Fluent document base and semantic element reset within its own root (C3.7).
- efa5edf: Allow the preview, shadow and React error entries to use the host’s React and React DOM 18 or 19 installation.

## 0.1.0-alpha.1

### Minor Changes

- Add DocumentDock, a controlled multi-document tab strip. Tabs drag to reorder, to move into another pane, or to open a pane. Arrow keys switch documents, and Ctrl+Shift+Arrow moves the active document to the neighboring pane.
- Add InspectorSection, Field, Callout, Kbd, and IconAction. SettingsShell accepts `chrome="plain"` so a dialog can keep its own title.
- Add the playground surface blocks: Notebook (cell chrome with editor and output slots), FileExplorer (tree, rename, and delete confirmation), KernelStatus, and ConsolePane.
- Re-export `usePanelRef` and `PanelImperativeHandle` (also as `ResizablePanelHandle`) from the resizable panels so a product can collapse a rail through `@molcrafts/ui` without importing `react-resizable-panels`.
- Add the shared workbench controls molvis consumes: ConfirmDialog, IconTabStrip, PlaybackControls (with `PLAYBACK_SPEED_STEPS`), StatusBadge and `canonicalStatusFor`, ThinkingBlock, ToggleAction, ToolButton, ToolCallRow, Tree, NodeInspector (with its row and section), ParameterField, ParameterGroup, the Workbench action/heartbeat/operation-state/status-strip/tag blocks, and WorkflowNode. Add the `@molcrafts/ui/workflow` entry with WorkflowCanvas, an editable free-layout workflow canvas. `ResizablePanelHandle` names the imperative panel handle. Outline buttons and the active tab no longer draw a border. Secondary buttons keep a 1px `input` border (hover `input-hover`, disabled `disabled-border`): their `neutral` fill equals `surface`, so without it they disappear on cards, dialogs and notebooks.
- Slider draws one thumb per value, so two values make a range slider, and supports `orientation="vertical"`. `thumbLabels` names each thumb. The rail is the neutral accessible stroke instead of a translucent brand color; thumbs have hover and pressed states, the `.mol-focus` indicator, a 44px touch target, and use the disabled slots when the slider is disabled (the previous `disabled:` classes never matched, because a thumb is not a form control).

### Patch Changes

- @molcrafts/ui-tokens@0.1.0-alpha.1

## 0.1.0-alpha.0

### Minor Changes

- 4a4e686: Default to comfortable 40px controls and platform UI fonts. Compact density requires an explicit constraint. Large controls are 48px; monospace is reserved for code and identifiers.
- d2306e8: Prepare the initial MolCrafts UI package family: owned Fluent 2 tokens, scoped React themes, compiled CSS and an independent managed Web Components runtime. Replace the old package names directly; no compatibility aliases. This initial alpha covers foundations and preview components; complete component contracts and real-product integration remain subsequent work.
- 606108a: Add the generic dashboard blocks products used to vendor: WorkbenchShell, WorkbenchHeader and useWorkbenchDock, ExplorerPanel, WorkSurface, ContentSection, MetaStrip and MeasureBand, MetricList, StatusInline, BandSkeleton and RowsSkeleton, plus StatusMark (the nine-word status vocabulary), Meter, NavList and a controlled ThemeToggle. ResizableHandle now draws row dividers inside vertical groups. Dialog and Sheet close buttons are 40px and no longer carry a tooltip, so Escape closes the overlay on the first press.

### Patch Changes

- 6ab0276: Add optional native Vega View and shared Vega-Lite compiler adapters, lifecycle/theme/data/signal/export contracts and consumer stories. Keep core UI independent of plotting runtimes. Constrain ScrollArea content sizing for wide tables.
- Updated dependencies [4a4e686]
- Updated dependencies [d2306e8]
  - @molcrafts/ui-tokens@0.1.0-alpha.0
