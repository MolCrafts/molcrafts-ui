/**
 * The preview header and notice: the bar that MolPlot charts, MolVis viewers
 * and sketch boards show when a report frames them. Private to the preview
 * mount; composed from Fluent controls.
 */

import { ErrorBar } from "../error/react";
import {
  Body1Strong,
  Caption1,
  Button,
  Menu,
  MenuDivider,
  MenuItem,
  MenuItemCheckbox,
  MenuItemRadio,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Spinner,
  Toolbar,
  ToolbarButton,
  ToolbarDivider,
  ToolbarToggleButton,
  Tooltip,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components";
import {
  ArrowDownloadRegular,
  FolderOpenRegular,
  BroomRegular,
  CubeRegular,
  CubeRotateRegular,
  FullScreenMaximizeRegular,
  FullScreenMinimizeRegular,
  MoleculeRegular,
  MoreHorizontalRegular,
  TableRegular,
  TargetRegular,
  ZoomInRegular,
  ZoomOutRegular,
} from "@fluentui/react-icons";
import { Fragment, type JSX, type ReactElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  type PreviewAction,
  type PreviewGroup,
  type PreviewHeaderOptions,
  type PreviewIconName,
  type PreviewMenuAction,
  type PreviewState,
  previewActions,
} from "./contract";

const ICONS: Record<PreviewIconName, ReactElement> = {
  open: <FolderOpenRegular />,
  "reset-view": <TargetRegular />,
  "zoom-in": <ZoomInRegular />,
  "zoom-out": <ZoomOutRegular />,
  fullscreen: <FullScreenMaximizeRegular />,
  "exit-fullscreen": <FullScreenMinimizeRegular />,
  table: <TableRegular />,
  projection: <CubeRegular />,
  spin: <CubeRotateRegular />,
  style: <MoleculeRegular />,
  export: <ArrowDownloadRegular />,
  clear: <BroomRegular />,
};

/** inspect and export fold into More when the bar is too narrow. */
const COLLAPSIBLE: ReadonlySet<PreviewGroup> = new Set(["inspect", "export"]);
/** Room the identity keeps before actions fold: enough to read a title. */
const IDENTITY_MIN_PX = 260;
const TOGGLES = "toggles";

const useStyles = makeStyles({
  header: {
    paddingBlock: tokens.spacingVerticalXS,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: tokens.spacingHorizontalM,
    paddingInlineStart: tokens.spacingHorizontalM,
    paddingInlineEnd: tokens.spacingHorizontalXS,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
  },
  identity: {
    display: "flex",
    alignItems: "center",
    columnGap: tokens.spacingHorizontalS,
    minWidth: 0,
    overflow: "hidden",
  },
  product: { flexShrink: 0, width: tokens.spacingHorizontalXL, height: tokens.spacingVerticalXL, objectFit: "contain" },
  title: { minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" },
  reading: { flexShrink: 0, whiteSpace: "nowrap", color: tokens.colorNeutralForeground2, fontVariantNumeric: "tabular-nums" },
  hidden: { display: "none" },
  toolbar: { flexShrink: 0, paddingBlock: 0, paddingInline: 0 },
  notice: {
    position: "absolute", inset: 0, overflow: "auto",
    padding: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorNeutralForeground1,
  },
  noticeBody: { display: "grid", justifyItems: "start", gap: tokens.spacingVerticalXS },
});

function isTyping(event: KeyboardEvent): boolean {
  // Inside a shadow root the event target is the host; the composed path has the real element.
  const target = event.composedPath()[0] ?? event.target;
  return target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"));
}

function hint(label: string, shortcut: string | undefined): string {
  return shortcut ? `${label} (${shortcut.toUpperCase()})` : label;
}

function MenuAction({ action }: { action: PreviewMenuAction }): JSX.Element {
  const radio = action.items.some((item) => item.checked !== undefined);
  const checked = action.items.filter((item) => item.checked).map((item) => item.id);
  return (
    <Menu checkedValues={{ [action.id]: checked }}>
      <Tooltip content={action.label} relationship="label">
        <MenuTrigger disableButtonEnhancement>
          <ToolbarButton icon={ICONS[action.icon]} aria-label={action.label} disabled={action.disabled} />
        </MenuTrigger>
      </Tooltip>
      <MenuPopover>
        <MenuList>
          {action.items.map((item) =>
            radio ? (
              <MenuItemRadio key={item.id} name={action.id} value={item.id} onClick={() => item.run()}>
                {item.label}
              </MenuItemRadio>
            ) : (
              <MenuItem key={item.id} onClick={() => item.run()}>
                {item.label}
              </MenuItem>
            ),
          )}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}

function ActionControl({ action }: { action: PreviewAction }): JSX.Element {
  if (action.kind === "menu") return <MenuAction action={action} />;
  const name = hint(action.label, action.shortcut);
  const shared = {
    icon: ICONS[action.icon],
    "aria-label": name,
    "aria-keyshortcuts": action.shortcut,
    disabled: action.disabled,
  };
  return (
    <Tooltip content={name} relationship="label">
      {action.kind === "toggle" ? (
        <ToolbarToggleButton {...shared} name={TOGGLES} value={action.id} />
      ) : (
        <ToolbarButton {...shared} onClick={() => action.run()} />
      )}
    </Tooltip>
  );
}

/** inspect and export, flattened into one menu for a narrow bar. */
function MoreMenu({ actions }: { actions: readonly PreviewAction[] }): JSX.Element {
  const pressed = actions.filter((action) => action.kind === "toggle" && action.pressed).map((action) => action.id);
  return (
    <Menu checkedValues={{ [TOGGLES]: pressed }}>
      <Tooltip content="More actions" relationship="label">
        <MenuTrigger disableButtonEnhancement>
          <ToolbarButton icon={<MoreHorizontalRegular />} aria-label="More actions" />
        </MenuTrigger>
      </Tooltip>
      <MenuPopover>
        <MenuList>
          {actions.map((action, index) => (
            <Fragment key={action.id}>
              {index > 0 && actions[index - 1]?.group !== action.group && <MenuDivider />}
              {action.kind === "toggle" ? (
                <MenuItemCheckbox name={TOGGLES} value={action.id} secondaryContent={action.shortcut?.toUpperCase()} disabled={action.disabled} onClick={() => action.onToggle(!action.pressed)}>
                  {action.label}
                </MenuItemCheckbox>
              ) : action.kind === "menu" ? (
                action.items.map((item) => (
                  <MenuItem key={item.id} disabled={action.disabled} onClick={() => item.run()}>
                    {action.label}: {item.label}
                  </MenuItem>
                ))
              ) : (
                <MenuItem secondaryContent={action.shortcut?.toUpperCase()} disabled={action.disabled} onClick={() => action.run()}>
                  {action.label}
                </MenuItem>
              )}
            </Fragment>
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}

/**
 * Product mark, what the figure shows, one reading or the current state,
 * then grouped icon actions. Read-only drops every action marked `mutates`.
 * The toolbar is one tab stop with arrow-key movement.
 */
export function PreviewHeader({ mode, product, productMarkUrl, title, meta, actions }: PreviewHeaderOptions): JSX.Element {
  const styles = useStyles();
  const rootRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const fullWidth = useRef(0);
  const [compact, setCompact] = useState(false);
  const visible = previewActions(mode, actions);
  const inline = compact ? visible.filter((action) => !COLLAPSIBLE.has(action.group)) : visible;
  const folded = compact ? visible.filter((action) => COLLAPSIBLE.has(action.group)) : [];

  // Fold when the actions would crowd the identity; measure while unfolded.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const toolbar = toolbarRef.current;
    if (!root || !toolbar) return;
    const measure = () => {
      if (!compact) fullWidth.current = toolbar.scrollWidth;
      const next = root.clientWidth > 0 && root.clientWidth < fullWidth.current + IDENTITY_MIN_PX;
      if (next !== compact) setCompact(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  });

  // One-key shortcuts while focus is not in a text field.
  useEffect(() => {
    const doc = rootRef.current?.ownerDocument;
    if (!doc) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return;
      const action = visible.find((item) => item.kind !== "menu" && item.shortcut?.toLowerCase() === event.key.toLowerCase());
      if (!action || action.disabled || action.kind === "menu") return;
      if (action.kind === "toggle") action.onToggle(!action.pressed);
      else action.run();
      event.preventDefault();
    };
    doc.addEventListener("keydown", onKey);
    return () => doc.removeEventListener("keydown", onKey);
  });

  const groups: PreviewAction[][] = [];
  for (const action of inline) {
    const last = groups[groups.length - 1];
    if (last && last[0]?.group === action.group) last.push(action);
    else groups.push([action]);
  }
  const pressed = inline.filter((action) => action.kind === "toggle" && action.pressed).map((action) => action.id);
  const toggle = (id: string) => {
    const action = inline.find((item) => item.id === id);
    if (action?.kind === "toggle") action.onToggle(!action.pressed);
  };

  return (
    <div ref={rootRef} role="group" aria-label={[product, title].filter(Boolean).join(": ")} className={styles.header}>
      <div className={styles.identity}>
        <Tooltip content={product} relationship="label">
          <img src={productMarkUrl} alt={product} tabIndex={0} className={styles.product} />
        </Tooltip>
        {title && (
          <Tooltip content={title} relationship="inaccessible">
            <Body1Strong className={styles.title}>{title}</Body1Strong>
          </Tooltip>
        )}
        {meta && <Caption1 className={mergeClasses(styles.reading, compact && styles.hidden)}>{meta}</Caption1>}
      </div>
      <Toolbar
        ref={toolbarRef}
        size="small"
        aria-label={`${title ?? product} actions`}
        className={styles.toolbar}
        checkedValues={{ [TOGGLES]: pressed }}
        onCheckedValueChange={(_, data) => {
          const changed = [...pressed.filter((id) => !data.checkedItems.includes(id)), ...data.checkedItems.filter((id) => !pressed.includes(id))];
          for (const id of changed) toggle(id);
        }}
      >
        {groups.map((group, index) => (
          <Fragment key={group[0]?.group}>
            {index > 0 && <ToolbarDivider />}
            {group.map((action) => (
              <ActionControl key={action.id} action={action} />
            ))}
          </Fragment>
        ))}
        {folded.length > 0 && (
          <>
            <ToolbarDivider />
            <MoreMenu actions={folded} />
          </>
        )}
      </Toolbar>
    </div>
  );
}

/** The notice owns the content state in the figure frame. */
export function PreviewNotice({ state }: { state: PreviewState }): JSX.Element | null {
  const styles = useStyles();
  if (state.kind === "ready") return null;
  if (state.kind === "loading") return <div className={styles.notice} role="status">
    <Spinner size="extra-tiny" label={state.message ?? "Loading…"} />
  </div>;
  return <div className={styles.notice}>
    {state.kind === "error" ? <ErrorBar sentence={state.message} explanation={state.explanation} detail={state.detail} /> : <div className={styles.noticeBody}>
      <Body1Strong as="h2">{state.message}</Body1Strong>
      {state.action && <Button size="small" onClick={state.action.run}>{state.action.label}</Button>}
    </div>}
  </div>;
}
