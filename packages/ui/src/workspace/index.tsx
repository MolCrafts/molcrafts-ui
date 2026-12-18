import { Button, Tooltip } from "@fluentui/react-components";
import { Dismiss16Regular } from "@fluentui/react-icons";
import {
  DockviewReact,
  type DockviewApi,
  type DockviewGroupPanel,
  type DockviewReadyEvent,
  type IDockviewHeaderActionsProps,
  type IDockviewPanel,
  type IDockviewPanelHeaderProps,
  type IDockviewPanelProps,
  type SerializedDockview,
} from "dockview-react";
import {
  createContext, forwardRef, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState,
  type KeyboardEvent, type ReactNode,
} from "react";
import { useDockviewTheme } from "./theme";

/** Dockview's base stylesheet without its named themes, read at build time. */
declare const DOCKVIEW_CSS: string;

/** Where a document is placed beside another. */
export type WorkspaceSide = "right" | "below" | "left" | "above";

/** One document the host has open: its identity, its tab label and whether it holds unsaved changes. */
export interface WorkspaceDocument {
  id: string;
  title: string;
  dirty?: boolean;
  /**
   * Whether the user can ask to close it (default true): a host's main view
   * — the canvas everything else edits — offers no close action.
   */
  closable?: boolean;
  /**
   * Where its tab opens: in a new pane on `side` (default right) of the open
   * document `reference`, so the two are seen side by side. Read when the tab
   * first opens; omitted, or with `reference` not open, it opens in the
   * active pane.
   */
  opensBeside?: { reference: string; side?: WorkspaceSide };
}

/**
 * The arrangement of panes and tabs, as `layout()` and `onLayoutChange` give
 * it: a JSON value for the host to store and hand back as `initialLayout`.
 */
export type WorkspaceLayout = SerializedDockview;

/** What a host asks of the workspace beyond its documents. */
export interface WorkspaceHandle {
  /** Bring document `id` forward in its pane and focus that pane. */
  activate(id: string): void;
  /**
   * Show document `id` in a new pane on `side` of document `reference`, so
   * the two are visible side by side. Nothing happens when either is not
   * open or `id` is `reference`.
   */
  placeBeside(id: string, reference: string, side?: WorkspaceSide): void;
  /** The current arrangement. */
  layout(): WorkspaceLayout;
}

export interface WorkspaceProps {
  /** The open documents, in the order new tabs are added. The host owns this list. */
  documents: readonly WorkspaceDocument[];
  /**
   * The content of document `id`. A document stays mounted while it is open,
   * hidden behind another tab or not, so a canvas or editor keeps its state.
   */
  renderDocument: (id: string) => ReactNode;
  /** The document the host wants in front; omitted, the workspace keeps its own. */
  activeId?: string;
  /** The document in front changed, by a click, a key or a move. */
  onActiveChange?: (id: string | undefined) => void;
  /**
   * The user asked to close document `id`: its pane's close action, the
   * close icon or a middle click on its tab, or Delete or Backspace on its
   * focused tab. The tab closes when the host drops the document from
   * `documents`, so unsaved changes can be confirmed first. Omitted, tabs
   * offer no close action.
   */
  onCloseRequest?: (id: string) => void;
  /** An arrangement `layout()` or `onLayoutChange` produced, restored at mount. */
  initialLayout?: WorkspaceLayout;
  /** Panes or tabs were added, moved, resized or closed. */
  onLayoutChange?: (layout: WorkspaceLayout) => void;
  /**
   * Whether panes show their tab strips (default true). Without them a pane
   * shows its document alone, for a host surface that has no chrome — the
   * documents stay mounted where they are, so switching surfaces does not
   * rebuild them.
   */
  tabs?: boolean;
  /** The workspace region's accessible name. */
  "aria-label"?: string;
}

interface Host {
  documents: ReadonlyMap<string, WorkspaceDocument>;
  renderDocument: (id: string) => ReactNode;
  onCloseRequest?: (id: string) => void;
}

const HostContext = createContext<Host | null>(null);

function useHost(): Host {
  const host = useContext(HostContext);
  if (!host) throw new Error("A workspace panel renders inside its Workspace");
  return host;
}

function DocumentPanel({ api }: IDockviewPanelProps) {
  const host = useHost();
  const styles = useDockviewTheme();
  return <div className={styles.content}>{host.renderDocument(api.id)}</div>;
}

/** How document `id` asks to close, or `undefined` when it cannot. */
function closeAction(host: Host, id: string): ((id: string) => void) | undefined {
  return host.documents.get(id)?.closable === false ? undefined : host.onCloseRequest;
}

function titleOf(host: Host, panel: { id: string; title?: string }): string {
  return host.documents.get(panel.id)?.title ?? panel.id;
}

/**
 * The tab's accessible name: its title, and its unsaved state, which the
 * mark beside the title shows only to the eye (a tab presents its children).
 */
function tabName(doc: WorkspaceDocument): string {
  return doc.dirty ? `${doc.title}, unsaved changes` : doc.title;
}

/**
 * A tab's label, unsaved mark and pointer close icon. The icon is a pointer
 * shortcut only — neither focusable nor exposed to assistive technology,
 * since a tab presents its children and a control inside it is a nested
 * interaction. The pane's close action and Delete or Backspace on a
 * focused tab are the accessible ways to close.
 */
function DocumentTab({ api }: IDockviewPanelHeaderProps) {
  const host = useHost();
  const styles = useDockviewTheme();
  const title = titleOf(host, api);
  const close = closeAction(host, api.id);
  return (
    <div
      className={styles.tab}
      title={title}
      onAuxClick={event => {
        if (event.button === 1 && close) close(api.id);
      }}
    >
      <span className={styles.title}>{title}</span>
      {host.documents.get(api.id)?.dirty && <span className={styles.dirty} aria-hidden />}
      {close && (
        <span
          className={styles.closeIcon}
          aria-hidden
          onPointerDown={event => event.stopPropagation()}
          onClick={event => {
            event.stopPropagation();
            close(api.id);
          }}
        >
          <Dismiss16Regular />
        </span>
      )}
    </div>
  );
}

/** A pane's action closing the document in front of it, beside its tab strip. */
function PaneActions({ activePanel }: IDockviewHeaderActionsProps) {
  const host = useHost();
  const styles = useDockviewTheme();
  const close = activePanel && closeAction(host, activePanel.id);
  if (!close || !activePanel) return null;
  const label = `Close ${titleOf(host, activePanel)}`;
  return (
    <div className={styles.actions}>
      <Tooltip content={label} relationship="label">
        <Button appearance="subtle" size="small" icon={<Dismiss16Regular />} onClick={() => close(activePanel.id)} />
      </Tooltip>
    </div>
  );
}

const components = { document: DocumentPanel };

/** Whether the focus is inside `element`, in a document or a shadow root. */
function holdsFocus(element: HTMLElement | null): boolean {
  if (!element) return false;
  const focused = (element.getRootNode() as Document | ShadowRoot).activeElement;
  return focused !== null && element.contains(focused);
}

/** The keyboard move: the pane in that direction, and the side a new one opens on. */
const MOVES = {
  ArrowLeft: ["left", "left"],
  ArrowRight: ["right", "right"],
  ArrowUp: ["up", "above"],
  ArrowDown: ["down", "below"],
} as const;

/**
 * Move `panel` into the pane beside its own in `key`'s direction, opening one
 * there when there is none and its pane keeps another document.
 */
function moveToAdjacent(api: DockviewApi, panel: IDockviewPanel, key: keyof typeof MOVES): void {
  const [direction, side] = MOVES[key];
  const adjacent = api.adjacentGroupInDirection(panel.group, direction) as DockviewGroupPanel | undefined;
  const target = adjacent ?? (panel.group.panels.length > 1
    ? api.addGroup({ referenceGroup: panel.group, direction: side })
    : undefined);
  if (target) panel.api.moveTo({ group: target });
}

/**
 * Open documents as tabs in one or more panes, side by side or stacked,
 * which the user rearranges by dragging a tab onto a pane's edge or with
 * Ctrl+Shift+Arrow. The host owns the documents, their content and close
 * decisions; the workspace owns the arrangement (Dockview).
 */
export const Workspace = forwardRef<WorkspaceHandle, WorkspaceProps>(function Workspace(props, ref) {
  const { documents, renderDocument, activeId, onCloseRequest, initialLayout, tabs = true } = props;
  const styles = useDockviewTheme();
  const [api, setApi] = useState<DockviewApi | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onActiveChange: props.onActiveChange, onLayoutChange: props.onLayoutChange });
  callbacks.current = { onActiveChange: props.onActiveChange, onLayoutChange: props.onLayoutChange };

  const host = useMemo<Host>(
    () => ({ documents: new Map(documents.map(doc => [doc.id, doc])), renderDocument, onCloseRequest }),
    [documents, renderDocument, onCloseRequest],
  );

  function onReady({ api: ready }: DockviewReadyEvent) {
    if (initialLayout) ready.fromJSON(initialLayout);
    ready.onDidActivePanelChange(({ panel }) => callbacks.current.onActiveChange?.(panel?.id));
    ready.onDidLayoutChange(() => callbacks.current.onLayoutChange?.(ready.toJSON()));
    setApi(ready);
  }

  useEffect(() => {
    if (!api) return;
    const open = new Set(documents.map(doc => doc.id));
    const focusWasInside = holdsFocus(root.current);
    for (const panel of [...api.panels]) {
      if (!open.has(panel.id)) api.removePanel(panel);
    }
    // A closed tab took the focus with it: hand it to the tab now in front.
    if (focusWasInside && !holdsFocus(root.current)) api.focus();
    for (const doc of documents) {
      const panel = api.getPanel(doc.id);
      if (panel) {
        if (panel.title !== tabName(doc)) panel.api.setTitle(tabName(doc));
        continue;
      }
      const beside = doc.opensBeside;
      const anchor = beside && api.getPanel(beside.reference);
      api.addPanel({
        id: doc.id,
        component: "document",
        title: tabName(doc),
        renderer: "always",
        ...(anchor && { position: { referencePanel: anchor, direction: beside.side ?? "right" } }),
      });
    }
  }, [api, documents]);

  useEffect(() => {
    if (!api) return;
    const show = (group: DockviewGroupPanel) => {
      group.model.header.hidden = !tabs;
    };
    api.groups.forEach(show);
    const added = api.onDidAddGroup(show);
    return () => added.dispose();
  }, [api, tabs]);

  useEffect(() => {
    if (!api || activeId === undefined || api.activePanel?.id === activeId) return;
    api.getPanel(activeId)?.api.setActive();
  }, [api, activeId, documents]);

  useImperativeHandle(ref, () => ({
    activate(id) {
      api?.getPanel(id)?.api.setActive();
    },
    placeBeside(id, reference, side = "right") {
      const panel = api?.getPanel(id);
      const anchor = api?.getPanel(reference);
      if (!api || !panel || !anchor || panel === anchor) return;
      panel.api.moveTo({ group: api.addGroup({ referencePanel: anchor, direction: side }) });
    },
    layout() {
      if (!api) throw new Error("The workspace has no layout before it mounts");
      return api.toJSON();
    },
  }), [api]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!api) return;
    const tab = (event.target as HTMLElement).closest<HTMLElement>("[role=tab][data-tab-panel-id]");
    if (tab && (event.key === "Delete" || event.key === "Backspace")) {
      // Dockview's tab list closes the panel on these keys by itself; the
      // host decides instead, so the key never reaches it.
      event.preventDefault();
      event.stopPropagation();
      const id = tab.dataset.tabPanelId as string;
      closeAction(host, id)?.(id);
      return;
    }
    if (!event.ctrlKey || !event.shiftKey || !(event.key in MOVES)) return;
    const panel = api.activePanel;
    if (!panel) return;
    event.preventDefault();
    moveToAdjacent(api, panel, event.key as keyof typeof MOVES);
  }

  return (
    <HostContext.Provider value={host}>
      <div ref={root} role="region" aria-label={props["aria-label"]} className={styles.root} onKeyDownCapture={onKeyDown}>
        <style>{DOCKVIEW_CSS}</style>
        <DockviewReact
          components={components}
          defaultTabComponent={DocumentTab}
          rightHeaderActionsComponent={PaneActions}
          theme={{ name: "molcrafts", className: styles.root }}
          defaultRenderer="always"
          disableFloatingGroups
          onReady={onReady}
        />
      </div>
    </HostContext.Provider>
  );
});
