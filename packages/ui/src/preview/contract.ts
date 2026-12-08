/**
 * The preview contract: the header MolPlot charts, MolVis viewers and sketch
 * boards show when a report frames them. Pure types and helpers; the React
 * header is `header.tsx`.
 *
 * Every preview declares a mode. `readonly` drops every action that changes
 * the content (`mutates: true`), whatever the product passes. View state
 * (zoom, projection, a hidden series) is not content and stays available.
 */

type PreviewMode = "readonly" | "edit";

/** Groups, in the order the header shows them. */
const PREVIEW_GROUPS = ["edit", "view", "inspect", "export"] as const;
export type PreviewGroup = (typeof PREVIEW_GROUPS)[number];

/** The icons a preview action may use; one Fluent Regular set for every product. */
export type PreviewIconName =
  | "open"
  | "reset-view"
  | "zoom-in"
  | "zoom-out"
  | "fullscreen"
  | "exit-fullscreen"
  | "table"
  | "projection"
  | "spin"
  | "style"
  | "export"
  | "clear";

interface PreviewActionBase {
  id: string;
  /** Accessible name and tooltip. */
  label: string;
  icon: PreviewIconName;
  group: PreviewGroup;
  /** Changes the content (not just the view). Dropped in read-only mode. */
  mutates?: boolean;
  disabled?: boolean;
}

interface PreviewKeyAction extends PreviewActionBase {
  /** One key, without modifiers, e.g. "f" or "+". Shown in the tooltip. */
  shortcut?: string;
}

interface PreviewButtonAction extends PreviewKeyAction {
  kind: "button";
  run(): void;
}

interface PreviewToggleAction extends PreviewKeyAction {
  kind: "toggle";
  pressed: boolean;
  onToggle(pressed: boolean): void;
}

interface PreviewMenuItem {
  id: string;
  label: string;
  run(): void;
  /** A choice among siblings, shown as a radio item. */
  checked?: boolean;
}

export interface PreviewMenuAction extends PreviewActionBase {
  kind: "menu";
  items: readonly PreviewMenuItem[];
}

export type PreviewAction = PreviewButtonAction | PreviewToggleAction | PreviewMenuAction;

export type PreviewState =
  | { kind: "ready" }
  | { kind: "loading"; message?: string }
  | { kind: "empty"; message: string; action?: NoticeAction }
  | { kind: "error"; message: string; explanation?: string; detail: string };

interface NoticeAction {
  label: string;
  run(): void;
}

export interface PreviewHeaderOptions {
  mode: PreviewMode;
  /** Accessible name and tooltip for the product mark. */
  product: string;
  /** URL of the product icon, supplied by the embedding host. */
  productMarkUrl: string;
  /** What the figure shows: a file name or a chart title. */
  title?: string;
  /** One short reading, e.g. "674 atoms · 732 bonds". */
  meta?: string;
  actions: readonly PreviewAction[];
}

/**
 * The actions a header shows, grouped in {@link PREVIEW_GROUPS} order and
 * stable within a group. Read-only never shows an action that mutates.
 */
export function previewActions(mode: PreviewMode, actions: readonly PreviewAction[]): PreviewAction[] {
  return actions
    .filter(action => mode === "edit" || !action.mutates)
    .sort((a, b) => PREVIEW_GROUPS.indexOf(a.group) - PREVIEW_GROUPS.indexOf(b.group));
}

/** A download name from what the figure shows: "Junction bond lengths" → "junction-bond-lengths.png". */
export function previewFileName(title: string | undefined, extension: string, fallback = "figure"): string {
  const stem = (title ?? "")
    .normalize("NFKD")
    .replace(/\.[a-z0-9]{1,5}$/i, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${stem === "" ? fallback : stem}.${extension.replace(/^\./, "")}`;
}
