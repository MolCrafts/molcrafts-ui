# Fluent UI adoption assessment

The [Fluent UI refactor specification](fluent-ui-refactor-spec.md) makes the final decisions on public exports, redesigns, package retirement and release acceptance. This inventory records the behavior and experiments used to reach those decisions.

Assessed against molcrafts-ui `b631552` and the published stable exports of `@fluentui/react-components@9.75.3`. The scope is the [React entry point](https://github.com/MolCrafts/molcrafts-ui/blob/b6315528d32002290a9d57a91b288c4661af0bd3/packages/ui/src/index.ts), its [block exports](https://github.com/MolCrafts/molcrafts-ui/blob/b6315528d32002290a9d57a91b288c4661af0bd3/packages/ui/src/components/blocks/blocks.ts), and the optional runtimes, as they stood at that commit. Component families below include their triggers, slots, and styling helpers. These are migration decisions and proposals. At that commit the packages still implemented the previous architecture.

Use Fluent UI React v9 directly for common controls. Private components compose those controls and consume official Fluent tokens. Give a specialist library ownership of interactions where it already solves the problem. A shared MolCrafts API earns its place through a domain model, a host integration, or a reused interaction that consumers would otherwise implement themselves. [Fluent React catalog](https://fluent2.microsoft.design/components/web/react) · [Published v9 declarations](https://unpkg.com/@fluentui/react-components@9.75.3/dist/index.d.ts) · [Fluent tokens](https://fluent2.microsoft.design/design-tokens/)

## Panel decisions

| Existing family | Recommended implementation | What the migration must carry over |
| --- | --- | --- |
| `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle`, panel refs | Remove the public MolCrafts wrappers. Use the already installed `react-resizable-panels` v4 `Group`, `Panel`, `Separator`, and `useDefaultLayout` directly. Use Fluent stroke and focus tokens on the separator. | Translate numeric percentages to explicit strings such as `"22%"`. Bare numbers in v4 mean pixels. Keep the storage IDs and panel IDs, including different visible-panel combinations. Preserve horizontal/vertical keyboard resize, constraints and imperative collapse. |
| `EdgePanel` | For a temporary side panel use Fluent `OverlayDrawer`. For a nonmodal rail use `InlineDrawer` or a grid region. A single resizable edge can use Microsoft Contrib’s `useResizeHandle`. For the MolVis bottom rail prefer a collapsible v4 `Panel` within the existing split layout. | The bottom rail pushes the viewer, keeps plugin state, and can reopen from a closed grip. Use an explicit open control or preserve the closed grip. Click-to-open, release threshold and restoring the last open height are distinct interactions. Decide these at the MolVis call site before retiring the pointer hook. |
| `WorkbenchShell`, `useWorkbenchDock`, `WorkbenchHeader` | Keep the landmark layout and named slots as a small composition where reused. Use v4 for sizing, Fluent `Breadcrumb` and `Toolbar` for the header, CSS for layout. | The dock collapses to a visible tab strip. Its collapsed height, restored sizes, and the optional no-dock layout are observable. The CI site imports the shell directly. |
| `DocumentDock` | For simple fixed tabs use Fluent `TabList`. For the existing reorder, split-on-drop, and cross-group move feature set, evaluate `dockview-react` in the document host. Retire the hand-written drop-target/index logic on adoption. | Today the product owns open documents, active IDs, close and move callbacks. Give Dockview ownership of layout and bind document lifetime to the host without two writable pane models. Preserve arrow navigation, Ctrl+Shift+Arrow, focus after close, and editor state while moving. Use the library’s theme variables for the small set of tab, border, active and drop-target colors. |

Fluent's stable v9 entry point has Drawer and a table column resize handle. For general split layouts Microsoft ships a separate Contrib hook that updates a CSS dimension. It suits a single adjustable edge. The existing panel library already owns group constraints, imperative collapse and persistence. Dockview adds tab groups, movement and serialized layout. Add it only at an entry point that needs docking. [Contrib resize handle](https://github.com/microsoft/fluentui-contrib/tree/main/packages/react-resize-handle) · [React Resizable Panels](https://github.com/bvaughn/react-resizable-panels) · [Dockview groups and layout](https://dockview.dev/docs/core/overview/) · [Dockview themes](https://dockview.dev/docs/core/theming/)

An isolated React 19/Chromium run under a real `FluentProvider` exercised three paths:

| Dependency | Observed result |
| --- | --- |
| `@fluentui-contrib/react-resize-handle@0.8.4` | ArrowRight on a focused handle grew a grid rail from 160 to 180 px. |
| `react-resizable-panels@4.14.3` | ArrowRight on the upstream separator grew the first panel from 198.75 to 238.5 px. Reloading restored that width using the upstream persistence hook. |
| `dockview-react@8.11.0` | Mounted three React documents in two groups. Moved B to index zero ahead of C with the panel API. Serializing and restoring the layout preserved both groups and the B/C order. |

The Dockview check exercised the API. Pointer drop targets, product shortcuts, close vetoes for unsaved documents if the host has them, and preserving a live editor during a move still need a product fixture. The Contrib check covered keyboard sizing. It did not exercise the MolVis snap gesture. Existing callers worth using for acceptance are Molab’s `apps/web/src/app/layout/AppShell.tsx`, MolVis’s `page/src/components/viewer/WorkbenchBottomPanel.tsx` and the CI site’s `site/src/App.tsx`.

## Common controls to retire from the public MolCrafts API

| MolCrafts families | Destination and call-site work |
| --- | --- |
| Button, ToggleAction, IconAction, ToolButton | Fluent `Button`, `ToggleButton`, `ToolbarButton`, `ToolbarToggleButton` and `Tooltip`. Carry accessible names, shortcut hints and pressed state. Migrate polymorphic links, destructive confirmations and old size variants explicitly. |
| Badge, WorkbenchTag | Fluent `Badge` for status and metadata. Use `Tag` for tag interaction. Translate domain meaning to Fluent appearance at the consumer. |
| Input, Textarea, Checkbox, Switch, Label, Field, NativeSelect | Use the corresponding Fluent components, including native-backed `Select`. Put units in the field label or adjacent content. Associate hints, validation and required state with the control. |
| Select, NumberField | Use `Dropdown` + `Option` for a custom option popup, `Select` for native options, `Combobox` when editable. Use `SpinButton` or numeric `Input` for numbers. Retain draft strings and commit-on-blur/Enter with bounds and step where required. Preserve numeric enum values in schema forms. |
| Slider | A single thumb uses Fluent `Slider`. Its value is scalar. For a real min/max field prefer two labelled Fluent controls when acceptable. Where callers require a shared rail with individually keyboard-operable thumbs, use the current Radix range behavior with Fluent tokens as a private exception. |
| Accordion, Collapsible, InspectorSection | Fluent `Accordion`, `AccordionItem`, `AccordionHeader`, `AccordionPanel`, or native `details` for simple disclosure. Preserve controlled expansion and the inspector’s lazy-first-mount/keep-alive behavior for expensive contents. |
| Dialog, AlertDialog, ConfirmDialog, Popover, Tooltip | Use Fluent dialog slots, `modalType="alert"` for interrupting confirmation, `Popover` and `Tooltip`. Migrate triggers, anchored positioning, focus return, nested providers and portal targets. Compose confirm/cancel buttons at the call site. |
| ContextMenu, DropdownMenu | Fluent `Menu` with `openOnContext` for context invocation, ordinary trigger for dropdowns. Carry submenu, checked/radio and keyboard invocation semantics. |
| Sheet | Fluent `OverlayDrawer` for modal sheets. Start, end and bottom are supported. The current top sheet needs a different placement or a private layout for a demonstrated consumer. |
| Tabs, IconTabStrip | Fluent `TabList`, `Tab` and optional `Tooltip`. The host renders the selected panel, associates its IDs/ARIA and decides whether inactive content stays mounted. |
| Card, Callout, Separator, ProgressSpinner, Skeleton | Fluent `Card` and its slots, `MessageBar`, `Divider`, `Spinner`, `Skeleton`/`SkeletonItem`. Preserve announcements only where the message needs one. |
| Table, Tree, NavList | Fluent `Table` for display, `DataGrid` for interactive grids, `Tree`/`FlatTree` for hierarchy, `Nav`/`NavItem` for navigation. Keep caption/footer HTML as needed. Move file metadata, expanded IDs and selection into the file/tree consumer. |
| Kbd, Code, ScrollArea, Meter | Use native `kbd`, `code`/`pre`, CSS overflow and `meter` with Fluent tokens. Migrate explicit scrollbar/viewport refs at their call sites. A measured scalar has meter semantics. Task completion uses Fluent `ProgressBar`. |
| Command and CommandDialog families | Use a Fluent `Dialog` around the existing cmdk behavior when filtering, ranking, grouped results and active-option navigation are required. A simple search picker can use `Combobox`. Keep command registration, shortcut activation and execution with the app. |
| WorkbenchAction, WorkbenchIconAction, WorkbenchToggleAction, WorkbenchDismissAction, WorkbenchRetryAction, ThemeToggle | Use Fluent buttons, toolbar controls and tooltip with the appropriate icon and label. The host owns retry, dismiss and selected color mode. Remove the action aliases. |

## Private compositions and product-owned views

| Current families | Recommended owner and remaining code |
| --- | --- |
| ParameterField | Keep the schema-to-control dispatcher, unit handling, validation and typed values. Render Fluent `Field`, `Input`, `Checkbox` and `Select`/`Dropdown`. |
| ParameterGroup, ContentSection, SettingsSection, SettingsRow, NodeInspectorRow, NodeInspectorSection, ExplorerPanel, WorkSurface | Inline semantic HTML, Fluent typography, fields and scoped grid/overflow styles into the owning view. These are mainly headings, rows, scroll regions and spacing. Retire individual public exports. |
| SettingsShell | Keep category selection, scroll-to-section, active-section tracking and navigation locking only where consumed. Compose Fluent Nav with semantic sections. MolVis imports this shell. |
| EmptyState, BandSkeleton, RowsSkeleton | Compose title, optional explanation/action, or Fluent skeleton items near the content they represent. Keep repeated content-specific skeleton shapes locally. |
| NodeInspector, WorkflowNode, WorkflowCanvas | Keep selected-node identity, graph roles, ports, document conversion and canvas integration. Compose inspector/header chrome from Fluent. FlowGram continues to own the graph editor interaction. |
| FileExplorer, buildFileTree, collectFolderIds | Keep file model and create/rename/delete commands in the file host. Render Fluent Tree and Menu. Preserve hierarchy/ordering in the pure tree utilities if reused. |
| Notebook, KernelStatus, ConsolePane | Keep cell rendering, run/stop callbacks, kernel lifecycle and output streams in the notebook feature. Use Fluent toolbar, buttons, badge, spinner and a native labelled log. Extract shared behavior only when consumers use it. |
| PlaybackControls | Keep trajectory callbacks and the playback-rate scale. Use Fluent toolbar, buttons and selection controls. MolVis is a direct consumer. |
| StatusBadge, StatusMark, canonicalStatusFor, statusToneFor, statusDotClass, statusFill | Keep status normalization, human labels and mappings to Fluent semantic colors/icons. Use Fluent Badge for rendering. Retire CSS-class helper exports after converting their callers. |
| StatusInline, MetaStrip, MeasureBand, MetricList | Keep the accessible segmented distribution when multiple status counts share a scale. Represent label/value/unit metadata with a description list, numeric meters and official typography. Place these compositions with the dashboard or inspector that needs them. |
| WorkbenchHeartbeat, WorkbenchStatusStrip, WorkbenchOperationState | Keep sync/refresh callbacks, state-to-message mapping, progress and live-region priority in the consuming workbench. Render with Fluent button, badge, spinner, progress, message bar or local empty state as appropriate. |
| ThinkingBlock, ToolCallRow | Move to the chat/tool activity feature. Compose disclosure, status, duration and code markup from Fluent controls and native elements. |
| PreviewHeader, PreviewNotice and the preview mount entry | Keep mode/action normalization and the imperative mount/update/destroy contract for embedded viewers. Compose Fluent toolbar/menu/message components. Mount Griffel styles and portals into the right document/shadow root and verify independent embedded themes. |

## Theme and package boundaries

- Replace React `ThemeScope` and the custom brand palette contract with `FluentProvider` plus official light/dark themes or Fluent brand variants. Apply `tokens` in React styles and official CSS variables in private CSS. Validate nested light/dark, an open portaled menu, SSR/hydration, forced colors and a shadow-root preview.
- Remove the general-purpose `@molcrafts/ui-tokens` aliases, generators and Tailwind mappings as their consumers move. Plain CSS and native hosts can consume the official theme without a React dependency. Keep split width, document ID, trajectory speed, and scientific scales in their respective layouts/data models. They have application meaning.
- The 13 managed native controls already come from Fluent Web Components. Adopt upstream registration/theme setup directly where sufficient. Check the current wrapper’s client-only registration, conflict handling and reduced-motion behavior before deleting it. [Official setup](https://fluent2.microsoft.design/get-started/develop)
- Retain optional Vega/Vega-Lite, FlowGram and Markdown/KaTeX entries for their rendering, lifecycle and data contracts. Feed chart chrome from the active Fluent theme. Maintain scientific encodings and publication/export colors with chart presets. Keep Markdown math parsing with the Markdown renderer.

## Migration order

1. Introduce FluentProvider in one real host. Migrate a settings form and an overlay to direct Fluent imports. Check light/dark, focus return and text scaling. Compare the page at the same viewport and mark the product CSS/token overrides that can be removed.
2. Replace the public resizable wrappers at their callers. Use Molab’s nested shell to test explicit units, drag, keyboard, collapse/reopen and restoration after reload/conditional panes. Use the MolVis bottom rail to decide whether the edge-pull gesture still earns private code.
3. Move the remaining common controls by family. Test a range slider, numeric commit, menu keyboard invocation and tab content lifetime where applicable. Delete each obsolete wrapper, variant helper and dependency once the importing packages move.
4. Migrate domain views to Fluent tokens. Validate the preview shadow root, the native host and a live Vega theme change before retiring the old token runtime. Pilot Dockview at the first real document host that needs cross-pane movement. Compare editor state, keyboard behavior and added bundle size there before adopting it.

This assessment changes repository guidance. Product packages, dependency manifests and runtime behavior will change in implementation PRs.

