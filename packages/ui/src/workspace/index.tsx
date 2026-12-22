import { Badge, Button, Toolbar, Tooltip, mergeClasses } from "@fluentui/react-components";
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
  type AddPanelPositionOptions,
  type SerializedDockview,
} from "dockview-react";
import {
  createContext, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState,
  type KeyboardEvent, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useDockviewTheme } from "./theme";

/** Dockview's base stylesheet without its named themes, read at build time. */
declare const DOCKVIEW_CSS: string;

/** Where a document is placed beside another. */
export type WorkspaceSide = "right" | "below" | "left" | "above";

/** One document the host has open: its identity, its tab label and whether it holds unsaved changes. */
export interface WorkspaceDocument {
  id: string;
  title: string;
  /** What the tab shows before its title: the document's kind or status. */
  icon?: ReactNode;
  /** The tab's tooltip, a longer name than the title (default: the title). */
  description?: string;
  dirty?: boolean;
  /**
   * A preview tab: one the host replaces with the next document it opens,
   * shown in italics. Double-clicking it asks `onPinRequest`.
   */
  preview?: boolean;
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
  /**
   * The document whose place its tab takes — its pane and position — when
   * that one closes in the same update (a preview tab the host replaces).
   * Read when the tab first opens. Without it, or `opensBeside`, a tab opens
   * after the document in front of the active pane.
   */
  replaces?: string;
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
  /**
   * The user brought another document to the front: a click, a key or a
   * move. Changes the host makes itself — opening, closing, `activeId` or
   * restoring `initialLayout` — are not reported back.
   */
  onActiveChange?: (id: string | undefined) => void;
  /**
   * The user asked to close document `id`: its pane's close action, the
   * close icon or a middle click on its tab, or Delete or Backspace on its
   * focused tab. The tab closes when the host drops the document from
   * `documents`, so unsaved changes can be confirmed first. Omitted, tabs
   * offer no close action.
   */
  onCloseRequest?: (id: string) => void;
  /** The user double-clicked preview document `id`'s tab, asking to keep it. */
  onPinRequest?: (id: string) => void;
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
  onPinRequest?: (id: string) => void;
  /** Each pane's document-actions element, by pane id. */
  slots: ReadonlyMap<string, HTMLElement>;
  setSlot: (pane: string, element: HTMLElement | null) => void;
}

const HostContext = createContext<Host | null>(null);

function useHost(): Host {
  const host = useContext(HostContext);
  if (!host) throw new Error("A workspace panel renders inside its Workspace");
  return host;
}

/**
 * Where a document's actions go: its pane's header while it is in front of
 * that pane, nowhere (`null`) while another tab covers it, and in place
 * (`undefined`) outside a workspace.
 */
const ActionsSlot = createContext<HTMLElement | null | undefined>(undefined);

function DocumentPanel({ api }: IDockviewPanelProps) {
  const host = useHost();
  const styles = useDockviewTheme();
  const [place, setPlace] = useState({ front: api.isVisible, pane: api.group.id });
  useEffect(() => {
    const update = () => setPlace({ front: api.isVisible, pane: api.group.id });
    update();
    const shown = api.onDidVisibilityChange(update);
    const moved = api.onDidGroupChange(update);
    return () => {
      shown.dispose();
      moved.dispose();
    };
  }, [api]);
  const slot = place.front ? host.slots.get(place.pane) ?? null : null;
  return <ActionsSlot.Provider value={slot}>
    <div className={styles.content} data-workspace-document={api.id}>{host.renderDocument(api.id)}</div>
  </ActionsSlot.Provider>;
}

/**
 * A document's commands — its primary action and overflow menu — shown at
 * the end of its pane's tab strip, in the toolbar named "Document commands",
 * while the document is in front, as an editor's actions are. Outside a
 * workspace they render in place; a pane without its tab strip does not
 * show them.
 */
export function WorkspaceDocumentActions({ children }: { children: ReactNode }) {
  const slot = useContext(ActionsSlot);
  const styles = useDockviewTheme();
  const commands = <Toolbar aria-label="Document commands" size="small" className={styles.commands}>{children}</Toolbar>;
  if (slot === undefined) return commands;
  return slot ? createPortal(commands, slot) : null;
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
  return `${doc.title}${doc.dirty ? ", unsaved changes" : ""}${doc.preview ? ", preview" : ""}`;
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
  const doc = host.documents.get(api.id);
  const title = titleOf(host, api);
  const close = closeAction(host, api.id);
  return (
    <div
      className={styles.tab}
      onAuxClick={event => {
        if (event.button === 1 && close) close(api.id);
      }}
      onDoubleClick={() => {
        if (doc?.preview) host.onPinRequest?.(api.id);
      }}
    >
      {doc?.icon && <span className={styles.icon} aria-hidden>{doc.icon}</span>}
      <Tooltip content={doc?.description ?? title} relationship="inaccessible">
        <span className={mergeClasses(styles.title, doc?.preview && styles.preview)}>{title}</span>
      </Tooltip>
      {doc?.dirty && <Badge size="tiny" color="important" aria-hidden />}
      {close && (
        // An anchor without href, so Fluent's button carries no focus stop into the tab.
        <Tooltip content={`Close ${doc ? tabName(doc) : title}`} relationship="label">
          <Button
            as="a"
            role={undefined}
            tabIndex={undefined}
            aria-hidden
            appearance="subtle"
            size="small"
            icon={<Dismiss16Regular />}
            onPointerDown={event => event.stopPropagation()}
            onClick={event => {
              event.stopPropagation();
              close(api.id);
            }}
          />
        </Tooltip>
      )}
    </div>
  );
}

/**
 * The end of a pane's tab strip: the actions of the document in front
 * (`WorkspaceDocumentActions`), then the action closing it.
 */
function PaneActions({ activePanel, group }: IDockviewHeaderActionsProps) {
  const host = useHost();
  const styles = useDockviewTheme();
  const { setSlot } = host;
  const pane = group.id;
  const slot = useCallback((element: HTMLDivElement | null) => setSlot(pane, element), [setSlot, pane]);
  const close = activePanel && closeAction(host, activePanel.id);
  const doc = activePanel && host.documents.get(activePanel.id);
  return (
    <div className={styles.actions}>
      <div ref={slot} className={styles.documentActions} />
      {close && activePanel && (
        <Tooltip content={`Close ${doc ? tabName(doc) : titleOf(host, activePanel)}`} relationship="label">
          <Button appearance="subtle" size="small" icon={<Dismiss16Regular />} onClick={() => close(activePanel.id)} />
        </Tooltip>
      )}
    </div>
  );
}

const components = { document: DocumentPanel };

/** The focused element when it is inside `element`, in a document or a shadow root. */
function focusWithin(element: HTMLElement | null): Element | null {
  if (!element) return null;
  const focused = (element.getRootNode() as Document | ShadowRoot).activeElement;
  return focused !== null && element.contains(focused) ? focused : null;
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
  const { documents, renderDocument, activeId, onCloseRequest, onPinRequest, initialLayout, tabs = true } = props;
  const styles = useDockviewTheme();
  const [api, setApi] = useState<DockviewApi | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onActiveChange: props.onActiveChange, onLayoutChange: props.onLayoutChange });
  callbacks.current = { onActiveChange: props.onActiveChange, onLayoutChange: props.onLayoutChange };

  const [slots, setSlots] = useState<ReadonlyMap<string, HTMLElement>>(new Map());
  const setSlot = useCallback((pane: string, element: HTMLElement | null) => {
    setSlots(current => {
      if ((current.get(pane) ?? null) === element) return current;
      const next = new Map(current);
      if (element) next.set(pane, element);
      else next.delete(pane);
      return next;
    });
  }, []);
  const host = useMemo<Host>(
    () => ({
      documents: new Map(documents.map(doc => [doc.id, doc])), renderDocument, onCloseRequest, onPinRequest, slots, setSlot,
    }),
    [documents, renderDocument, onCloseRequest, onPinRequest, slots, setSlot],
  );

  function onReady({ api: ready }: DockviewReadyEvent) {
    // Announcements are off, yet Dockview keeps its live regions; the empty
    // assertive one would stand in the page as a permanent alert.
    for (const region of root.current?.querySelectorAll(".dv-live-region, .dv-live-region-assertive") ?? []) {
      region.remove();
    }
    if (initialLayout) ready.fromJSON(initialLayout);
    // The host's own changes go through the API; only the user's are reported.
    ready.onDidActivePanelChange(({ panel, origin }) => {
      if (origin === "user") callbacks.current.onActiveChange?.(panel?.id);
    });
    ready.onDidLayoutChange(() => callbacks.current.onLayoutChange?.(ready.toJSON()));
    setApi(ready);
  }

  useEffect(() => {
    if (!api) return;
    const open = new Set(documents.map(doc => doc.id));
    const add = (doc: WorkspaceDocument, position: AddPanelPositionOptions | undefined) => api.addPanel({
      id: doc.id,
      component: "document",
      title: tabName(doc),
      renderer: "always",
      ...(position && { position }),
    });
    // A replacement takes its place before the replaced tab goes, while its pane is still there.
    for (const doc of documents) {
      const replaced = !api.getPanel(doc.id) && doc.replaces !== undefined && !open.has(doc.replaces)
        ? api.getPanel(doc.replaces)
        : undefined;
      if (replaced) {
        add(doc, { referenceGroup: replaced.group, index: replaced.group.panels.indexOf(replaced) });
      }
    }
    const focused = focusWithin(root.current);
    const focusedDocument = focused?.closest("[data-workspace-document]")?.getAttribute("data-workspace-document");
    const closed = api.panels.filter(panel => !open.has(panel.id));
    for (const panel of closed) api.removePanel(panel);
    // The focus was on the workspace's own controls (a tab, a close action)
    // or in a closed document: hand it to the pane now in front. Focus in a
    // document that stays open stays where it is.
    if (focused && closed.length > 0 && !(focusedDocument && open.has(focusedDocument))) api.focus();
    for (const doc of documents) {
      const panel = api.getPanel(doc.id);
      if (panel) {
        if (panel.title !== tabName(doc)) panel.api.setTitle(tabName(doc));
        continue;
      }
      const beside = doc.opensBeside;
      const anchor = beside && api.getPanel(beside.reference);
      const front = api.activePanel;
      add(doc, anchor
        ? { referencePanel: anchor, direction: beside.side ?? "right" }
        : front && { referenceGroup: front.group, index: front.group.panels.indexOf(front) + 1 });
    }
  }, [api, documents]);

  useEffect(() => {
    if (!api) return;
    const show = (group: DockviewGroupPanel) => {
      group.model.header.hidden = !tabs;
      // A pane is a group of tabs, not a landmark: the documents name their
      // own regions, and a pane named after its tab would repeat that name.
      group.element.setAttribute("role", "group");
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
          // The host opens and closes documents; it announces what it chooses
          // to, and no empty assertive region stands in the page.
          announcements={false}
          onReady={onReady}
        />
      </div>
    </HostContext.Provider>
  );
});
