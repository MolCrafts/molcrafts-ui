import { Body1Strong, Card, FluentProvider, makeStyles, tokens } from "@fluentui/react-components";
import { VegaLiteView, type VegaLiteSpec } from "@molcrafts/ui-vega-lite";
import { defineMolcraftsChart } from "@molcrafts/ui-vega-lite/element";
import { createNativeErrorBar } from "@molcrafts/ui/native-error";
import { ErrorBar, type ErrorBarOptions } from "@molcrafts/ui/react-error";
import { createElement, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { applyDocumentTheme, subscribeToSystemTheme, systemTheme } from "./document-theme";

const expression = new URLSearchParams(location.search).has("single")
  ? ")" + "a".repeat(1800)
  : Array.from({ length: 60 }, (_, i) => `row ${i + 1}: missing measurement`).join("\n");
const spec: VegaLiteSpec = {
  data: { values: [{ value: 1 }] }, mark: "point",
  params: [{ name: "measurement", expr: expression }],
  encoding: { x: { field: "value", type: "quantitative" } },
};
const useStyles = makeStyles({
  cards: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: tokens.spacingHorizontalL, padding: tokens.spacingHorizontalL },
  card: { width: "320px", maxWidth: "100%" },
});

const host = new URLSearchParams(location.search).get("host");

function DismissibleError({ native }: { native?: boolean }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  const options: ErrorBarOptions = {
    sentence: "Could not display Record measurement history.",
    explanation: "The record contains an invalid measurement.",
    detail: expression,
    dismiss: () => setVisible(false),
  };
  if (!native) return <ErrorBar {...options} />;
  return <div ref={element => {
    if (!element) return;
    const target = host === "shadow" ? element.shadowRoot ?? element.attachShadow({ mode: "open" }) : element;
    const bar = createNativeErrorBar(options);
    target.append(bar);
    return () => bar.remove();
  }} />;
}

function History() {
  const styles = useStyles();
  const theme = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
  useLayoutEffect(() => applyDocumentTheme(theme), [theme]);
  const label = "Record measurement history";
  return <FluentProvider theme={theme}><main className={styles.cards}>
    <Card aria-labelledby="history" className={styles.card}>
      <Body1Strong as="h2" id="history">History</Body1Strong>
      {host ? <DismissibleError /> : <VegaLiteView label={label} labelHidden height={72} spec={spec} />}
    </Card>
    <Card aria-labelledby="native-history" className={styles.card}>
      <Body1Strong as="h2" id="native-history">Native history</Body1Strong>
      {host ? <DismissibleError native /> : createElement("molcrafts-chart", { label, "label-hidden": "" },
        <script type="application/json">{JSON.stringify(spec)}</script>)}
    </Card>
  </main></FluentProvider>;
}

defineMolcraftsChart();
createRoot(document.getElementById("root")!).render(<History />);
