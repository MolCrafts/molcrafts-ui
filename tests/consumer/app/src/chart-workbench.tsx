import {
  Body1Strong, Button, Caption1Strong, Combobox, Dialog, DialogActions, DialogBody, DialogContent,
  DialogSurface, DialogTitle, DialogTrigger, Field, Input, Menu, MenuItemRadio, MenuList,
  MenuPopover, MenuTrigger, Option, Radio, RadioGroup, Tab, TabList, Tooltip, makeStyles, tokens,
} from "@fluentui/react-components";
import {
  ArrowExportRegular, ArrowResetRegular, ChartMultiple20Filled, ChartMultiple20Regular, DarkThemeRegular, DismissRegular,
  PanelRightRegular, RulerFilled, RulerRegular, SearchRegular, SettingsRegular, TableRegular,
} from "@fluentui/react-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

const modes = ["System", "Light", "Dark"];
const useStyles = makeStyles({
  bar: { height: `calc(${tokens.spacingVerticalXXXL} + ${tokens.spacingVerticalS})`, boxSizing: "border-box", paddingInline: tokens.spacingHorizontalS,
    display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center",
    backgroundColor: tokens.colorNeutralBackground3 },
  group: { display: "flex", alignItems: "center", gap: tokens.spacingHorizontalXS },
  end: { justifySelf: "end", display: "flex", alignItems: "center", gap: tokens.spacingHorizontalXS },
  button: { minWidth: `calc(${tokens.spacingHorizontalXXL} + ${tokens.spacingHorizontalXS})`, width: `calc(${tokens.spacingHorizontalXXL} + ${tokens.spacingHorizontalXS})`, height: `calc(${tokens.spacingVerticalXXL} + ${tokens.spacingVerticalXS})`, padding: 0 },
  divider: { height: tokens.spacingVerticalXL, width: tokens.strokeWidthThin, backgroundColor: tokens.colorNeutralStroke2 },
  searchField: { position: "relative", display: "flex", alignItems: "center" },
  searchIcon: { position: "absolute", insetInlineStart: tokens.spacingHorizontalS, pointerEvents: "none", color: tokens.colorNeutralForeground2 },
  search: { paddingInlineStart: tokens.spacingHorizontalXXL, width: "min(300px, 30vw)", minWidth: 0, height: `calc(${tokens.spacingVerticalXXL} + ${tokens.spacingVerticalXS})`, minHeight: 0 },
  list: { width: "min(600px, 90vw)" },
  option: { minHeight: tokens.spacingVerticalXXXL, boxSizing: "border-box" },
  key: { marginInlineStart: "auto", color: tokens.colorNeutralForeground2, fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200, lineHeight: tokens.lineHeightBase200, paddingInline: tokens.spacingHorizontalXS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`, borderRadius: tokens.borderRadiusSmall },
  workspace: { display: "flex", alignItems: "stretch" },
  rail: { width: `calc(${tokens.spacingHorizontalXXXL} + ${tokens.spacingHorizontalM})`, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center",
    paddingBlock: tokens.spacingVerticalXS, gap: tokens.spacingVerticalXXS, backgroundColor: tokens.colorNeutralBackground3 },
  tool: { width: `calc(${tokens.spacingHorizontalXXXL} + ${tokens.spacingHorizontalXS})`, height: `calc(${tokens.spacingVerticalXXXL} + ${tokens.spacingVerticalXS})`, maxWidth: "none", position: "relative",
    '&[aria-pressed="true"]::before': { content: '""', position: "absolute", insetInlineStart: 0,
      height: tokens.spacingVerticalXL, width: tokens.strokeWidthThick, backgroundColor: tokens.colorCompoundBrandStroke } },
  panel: { width: "min(360px, 32vw)", flexShrink: 0, backgroundColor: tokens.colorNeutralBackground1, boxSizing: "border-box",
    borderInlineStartWidth: tokens.strokeWidthThin, borderInlineStartStyle: "solid", borderInlineStartColor: tokens.colorNeutralStroke2 },
  row: { display: "flex", alignItems: "center", justifyContent: "space-between", height: `calc(${tokens.spacingVerticalXXXL} + ${tokens.spacingVerticalXS})`,
    paddingInlineStart: tokens.spacingHorizontalL, paddingInlineEnd: tokens.spacingHorizontalS, boxSizing: "border-box",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}` },
  fields: { paddingInline: tokens.spacingHorizontalL },
  content: { flex: 1, minWidth: 0, padding: tokens.spacingHorizontalL },
});

interface Props {
  children: ReactNode;
  theme: string;
  setTheme: (mode: string) => void;
  points: { x: number; y: number }[];
  autoWidth: number;
  width: string;
  setWidth: (value: string) => void;
  exportSvg: () => void;
  exportAvailable: boolean;
}

export function ChartWorkbench({ children, theme, setTheme, points, autoWidth, width, setWidth, exportSvg, exportAvailable }: Props) {
  const s = useStyles();
  const inspectorTrigger = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState(true);
  const [tab, setTab] = useState("dimensions");
  const [settings, setSettings] = useState(false);
  const [query, setQuery] = useState("");
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "Option+I" : "Alt+I";
  const toggleLabel = `Toggle inspector (${shortcut})`;
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.code === "KeyI") {
        event.preventDefault();
        setPanel(open => !open);
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, []);
  const commands = [
    { name: "Toggle inspector", key: shortcut, run: () => setPanel(open => !open) },
    { name: "Export SVG", disabled: !exportAvailable, run: exportSvg },
    { name: "Settings", run: () => setSettings(true) },
  ];
  const matches = commands.filter(command => command.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <header className={s.bar}>
      <div className={s.group}><Tooltip relationship="label" content="MolCrafts"><span role="img" aria-label="MolCrafts" tabIndex={0}><ChartMultiple20Regular /></span></Tooltip>
        <span aria-hidden="true" className={s.divider} />
        <Tooltip relationship="label" content="Export SVG"><Button className={s.button} appearance="subtle"
          disabled={!exportAvailable} icon={<ArrowExportRegular />} onClick={exportSvg} /></Tooltip>
      </div>
      <div className={s.searchField}><Combobox appearance="underline" className={s.search} size="small" expandIcon={null} freeform aria-label="Search commands" placeholder="Search" value={query} selectedOptions={[]}
        listbox={{ className: s.list }} positioning={{ position: "below", align: "center", matchTargetSize: undefined }}
        onOpenChange={(_, data) => { if (!data.open) setQuery(""); }}
        onChange={event => setQuery(event.target.value)} onOptionSelect={(_, data) => {
          commands.find(command => command.name === data.optionValue)?.run();
          setQuery("");
        }}>
        {matches.map(command => <Option key={command.name} className={s.option} value={command.name} text={command.name}
          disabled={command.disabled}>{command.name}{command.key && <kbd className={s.key}>{command.key}</kbd>}</Option>)}
        {matches.length === 0 && <Option className={s.option} value="clear" text="Clear filter">No commands match “{query}”. Clear filter</Option>}
      </Combobox><SearchRegular className={s.searchIcon} /></div>
      <div className={s.end}>
        <Tooltip relationship="label" content={toggleLabel}><Button ref={inspectorTrigger} className={s.button} appearance="subtle" aria-pressed={panel}
          icon={<PanelRightRegular />} onClick={() => setPanel(!panel)} /></Tooltip>
        <span aria-hidden="true" className={s.divider} />
        <Menu checkedValues={{ theme: [theme] }}>
          <Tooltip relationship="label" content="Theme"><MenuTrigger disableButtonEnhancement><Button className={s.button}
            appearance="subtle" aria-label="Theme" icon={<DarkThemeRegular />} /></MenuTrigger></Tooltip>
          <MenuPopover><MenuList>{modes.map(mode => <MenuItemRadio key={mode} name="theme" value={mode.toLowerCase()}
            onClick={() => setTheme(mode.toLowerCase())}>{mode}</MenuItemRadio>)}</MenuList></MenuPopover>
        </Menu>
        <Tooltip relationship="label" content="Settings"><Button className={s.button} appearance="subtle"
          icon={<SettingsRegular />} onClick={() => setSettings(true)} /></Tooltip>
        <Dialog open={settings} onOpenChange={(_, data) => setSettings(data.open)}>
          <DialogSurface><DialogBody><DialogTitle>Settings</DialogTitle><DialogContent>
            <Field label="Theme"><RadioGroup value={theme} onChange={(_, data) => setTheme(data.value)}>
              {modes.map(mode => <Radio key={mode} value={mode.toLowerCase()} label={mode} />)}
            </RadioGroup></Field></DialogContent>
            <DialogActions><DialogTrigger action="close" disableButtonEnhancement><Button>Close</Button></DialogTrigger></DialogActions>
          </DialogBody></DialogSurface>
        </Dialog>
      </div>
    </header>
    <div className={s.workspace}>
      <div className={s.content}>{children}</div>
      {panel && <aside aria-label="Inspector" className={s.panel}>
        <div className={s.row}><Body1Strong as="h2">Inspector</Body1Strong>
          <Tooltip relationship="label" content="Close inspector"><Button className={s.button} appearance="subtle"
            icon={<DismissRegular />} onClick={() => { setPanel(false); inspectorTrigger.current?.focus(); }} /></Tooltip></div>
        <TabList aria-label="Inspector views" selectedValue={tab} onTabSelect={(_, data) => setTab(String(data.value))}>
          <Tooltip relationship="label" content="Dimensions"><Tab id="dimensions-tab" aria-controls="inspector-content" value="dimensions" icon={<RulerRegular />} /></Tooltip>
          <Tooltip relationship="label" content="Data"><Tab id="data-tab" aria-controls="inspector-content" value="data" icon={<TableRegular />} /></Tooltip>
        </TabList>
        <div role="tabpanel" id="inspector-content" aria-labelledby={tab + "-tab"}>
        {tab === "dimensions" ? <>
          <div className={s.row}><Caption1Strong as="h3">Dimensions (px)</Caption1Strong>
            <Tooltip relationship="label" content="Reset width"><Button appearance="subtle" className={s.button}
              icon={<ArrowResetRegular />} onClick={() => setWidth("")} /></Tooltip></div>
          <Field label="Width" className={s.fields} validationMessage={width && Number(width) <= 0 ? "Width must be positive." : undefined}><Input appearance="underline" contentAfter="px" type="number" min={1} placeholder={String(autoWidth)}
            value={width} onChange={(_, data) => setWidth(data.value)} /></Field>
        </> : <>
          <div className={s.row}><Caption1Strong as="h3">Measurements ({points.length})</Caption1Strong></div>
          <ol className={s.fields}>{points.map(point => <li key={point.x}>{point.x}, {point.y}</li>)}</ol>
        </>}
        </div>
      </aside>}
      <div role="group" aria-label="Activity rail" className={s.rail}>
        <Tooltip relationship="label" content="Chart canvas"><Button appearance="subtle" className={s.tool}
          aria-pressed={!panel} icon={panel ? <ChartMultiple20Regular /> : <ChartMultiple20Filled />} onClick={() => setPanel(false)} /></Tooltip>
        <Tooltip relationship="label" content="Chart inspector"><Button appearance="subtle" className={s.tool}
          aria-pressed={panel} icon={panel ? <RulerFilled /> : <RulerRegular />} onClick={() => setPanel(true)} /></Tooltip>
      </div>
    </div>
  </>;
}
