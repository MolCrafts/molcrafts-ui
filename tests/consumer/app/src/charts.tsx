/**
 * A React host on Fluent: the chart viewers render under its provider, and an
 * embedded preview mounts beside them the way a report page would.
 */
import { Button, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger, FluentProvider, Toolbar, ToolbarButton, makeStyles, tokens, typographyStyles, Tooltip, Link, Caption1, Body1Strong } from "@fluentui/react-components";
import { ArrowFitRegular, EyeRegular, InfoRegular } from "@fluentui/react-icons";
import { ChartWorkbench } from "./chart-workbench";
import { mountPreviewHeader } from "@molcrafts/ui/preview";
import { VegaView, type VegaSpec, type VegaViewHandle } from "@molcrafts/ui-vega";
import { VegaLiteView, type VegaLiteSpec } from "@molcrafts/ui-vega-lite";
import { StrictMode, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { applyDocumentTheme, subscribeToSystemTheme, systemTheme } from "./document-theme";
import { dark, light } from "./brand";
import { createRoot } from "react-dom/client";

/** A data color: it belongs to the spec and no theme changes it. */
const SERIES = "steelblue";

const raw: VegaSpec = {
  padding: 0, autosize: { type: "fit", contains: "padding" },
  signals: [{ name: "offset", value: 0 }], data: [{ name: "points", values: [{ x: 1, y: 2 }, { x: 2, y: 4 }] }],
  scales: [{ name: "x", type: "linear", domain: [0, 3], range: "width" }, { name: "y", type: "linear", domain: [0, 10], range: "height" }],
  axes: [{ orient: "bottom", scale: "x", title: "Step" }],
  marks: [{ type: "symbol", from: { data: "points" }, encode: { update: {
    x: { scale: "x", field: "x" }, y: { scale: "y", signal: "datum.y + offset" }, size: { value: 90 }, fill: { value: SERIES },
  } } }],
};
const lite: VegaLiteSpec = {
  autosize: { type: "fit", contains: "padding" }, data: { values: [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 1 }] },
  mark: { type: "line", color: SERIES, point: true, tooltip: true },
  encoding: { x: { field: "x", type: "quantitative" }, y: { field: "y", type: "quantitative" } },
};
const useStyles = makeStyles({
  title: typographyStyles.title1,
  controls: { display: "flex", alignItems: "baseline", gap: tokens.spacingHorizontalM },
  charts: { display: "grid", rowGap: tokens.spacingVerticalL, marginBlock: tokens.spacingVerticalL },
});

function Embed() {
  const host = useRef<HTMLDivElement>(null);
  const [ran, setRan] = useState("");
  useEffect(() => {
    const mounted = mountPreviewHeader(host.current!, {
      mode: "readonly", product: "Sketch", productMarkUrl: new URL("./sketch-mark.svg", import.meta.url).href, title: "Embedded in a Fluent host",
      actions: [
        { kind: "button", id: "fit", label: "Reset view", icon: "reset-view", group: "view", run: () => setRan("fit") },
        { kind: "menu", id: "export", label: "Export", icon: "export", group: "export", items: [{ id: "png", label: "PNG image", run: () => setRan("png") }] },
      ],
    }, { theme: "dark" });
    return () => mounted.destroy();
  }, []);
  return <section aria-label="Embedded preview"><div ref={host} id="embed" /><output aria-label="Embed action">{ran}</output></section>;
}

function Charts() {
  const styles = useStyles();
  const figure = useRef<HTMLDivElement>(null);
  const handle = useRef<VegaViewHandle>(null);
  const [signal, setSignal] = useState(0);
  const [signals, setSignals] = useState({ offset: 0 });
  const [data, setData] = useState({ points: [{ x: 1, y: 2 }, { x: 2, y: 4 }] });
  const [mounted, setMounted] = useState(true);
  const preferred = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
  const [choice, setChoice] = useState("system");
  const theme = choice === "system" ? preferred : choice === "dark" ? dark : light;
  const otherTheme = theme === light ? dark : light;
  const [empty, setEmpty] = useState(true);
  const [invalidLite, setInvalidLite] = useState(true);
  const [width, setWidth] = useState(460);
  const [customWidth, setCustomWidth] = useState("");
  const [broken, setBroken] = useState(false);
  const [svg, setSvg] = useState("");
  const [ready, setReady] = useState(0);
  const available = mounted && !broken && ready > 0;
  useLayoutEffect(() => applyDocumentTheme(theme), [theme]);
  return <FluentProvider data-testid="page-provider" theme={theme}>
    <ChartWorkbench theme={choice} setTheme={setChoice} points={data.points} width={customWidth} setWidth={setCustomWidth}
      autoWidth={width} exportAvailable={available} exportSvg={async () => setSvg(await handle.current!.exportSVG())}>
    <main>
      <h1 className={styles.title}>Chart viewers in a Fluent host</h1>
      <p><Link href="#measurements">View measurements</Link></p>
      <header className={styles.controls}><Body1Strong as="h2">Chart controls</Body1Strong>
        {available && <Caption1>Signal <output aria-label="Signal value">{signal}</output> · Renders <output aria-label="Ready count">{ready}</output></Caption1>}
      </header>
      <Toolbar aria-label="Chart controls">
        <Tooltip content="Resize chart" relationship="label"><ToolbarButton icon={<ArrowFitRegular />} onClick={() => setWidth(width === 460 ? 280 : 460)} /></Tooltip>
        <ToolbarButton onClick={() => setSignals({ offset: 2 })}>Update signal</ToolbarButton>
        <ToolbarButton onClick={() => setData({ points: [{ x: 1, y: 8 }] })}>Update chart data</ToolbarButton>
        <ToolbarButton onClick={() => setBroken(!broken)}>{broken ? "Restore measurements" : "Invalid spec"}</ToolbarButton>
        <ToolbarButton onClick={() => setInvalidLite(false)}>Load sample series</ToolbarButton>
        <Tooltip content="Mount chart" relationship="label"><ToolbarButton aria-pressed={mounted} icon={<EyeRegular />} onClick={() => setMounted(!mounted)} /></Tooltip>
      </Toolbar>
      <output hidden aria-label="Exported SVG">{svg}</output>
      <div id="measurements" className={styles.charts} style={{ width: Number(customWidth) > 0 ? Number(customWidth) : width, maxWidth: "100%" }} data-testid="charts">
        {mounted && <VegaView ref={figure} label="Native Vega measurements" description="Two measurements, updated by controls."
          spec={broken ? { signals: [{ name: "bad", update: "missingFunction()" }] } : raw}
          height={150} viewRef={handle} data={data} signals={signals} signalNames={["offset"]}
          onSignalChange={(_, value) => setSignal(Number(value))} onReady={() => setReady(n => n + 1)} />}
        <VegaLiteView label="Vega-Lite measurements" description="Values 2, 4 and 1." spec={lite} height={160} />
        <VegaLiteView label="Proportional measurements" labelHidden spec={lite} aspectRatio={4 / 3} />
        <VegaView label="Canvas measurements" spec={raw} height={100} renderer="canvas" />
        <VegaView label="Loading measurements" spec={raw} loading height={20} />
        <VegaView label="Empty measurements" spec={raw} empty={empty ? { density: "panel", message: "No measurements",
          action: { label: "Load sample data", run: () => setEmpty(false) } } : undefined} height={20} />
        <VegaLiteView label="Invalid Lite measurements"
          spec={invalidLite ? { ...lite, transform: [{ calculate: "missingFunction()", as: "missing" }] } : lite} height={20} />
      </div>
      {/* A nested provider: the chart inside follows the nearest theme. */}
      <FluentProvider theme={otherTheme} data-testid="nested">
        <Dialog>
          <Tooltip relationship="label" content="Measurement details"><DialogTrigger disableButtonEnhancement><Button aria-label="Measurement details" icon={<InfoRegular />} /></DialogTrigger></Tooltip>
          <DialogSurface><DialogBody><DialogTitle>Measurement details</DialogTitle>
            <DialogContent><p>The series contains three measurements.</p></DialogContent>
            <DialogTrigger action="close" disableButtonEnhancement><Button>Close details</Button></DialogTrigger>
          </DialogBody></DialogSurface>
        </Dialog>
        <VegaLiteView label="Nested measurements" labelHidden spec={lite} height={80} />
      </FluentProvider>
      <Embed />
      <Tooltip relationship="label" content="View measurements"><Button appearance="primary" icon={<EyeRegular />}
        disabled={!mounted} onClick={() => figure.current?.focus()} /></Tooltip>
    </main>
    </ChartWorkbench>
  </FluentProvider>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><Charts /></StrictMode>);
