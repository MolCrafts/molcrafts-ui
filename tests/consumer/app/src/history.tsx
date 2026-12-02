import { Body1Strong, Card, FluentProvider, makeStyles, tokens } from "@fluentui/react-components";
import { VegaLiteView, type VegaLiteSpec } from "@molcrafts/ui-vega-lite";
import { defineMolcraftsChart } from "@molcrafts/ui-vega-lite/element";
import { createElement, useLayoutEffect, useSyncExternalStore } from "react";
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

function History() {
  const styles = useStyles();
  const theme = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
  useLayoutEffect(() => applyDocumentTheme(theme), [theme]);
  return <FluentProvider theme={theme}><main className={styles.cards}>
    <Card className={styles.card}>
      <Body1Strong as="h2">History</Body1Strong>
      <VegaLiteView label="Record measurement history" labelHidden height={72} spec={spec} />
    </Card>
    <Card className={styles.card}>
      <Body1Strong as="h2">Native history</Body1Strong>
      {createElement("molcrafts-chart", { label: "Native measurement history", "label-hidden": "" },
        <script type="application/json">{JSON.stringify(spec)}</script>)}
    </Card>
  </main></FluentProvider>;
}

defineMolcraftsChart();
createRoot(document.getElementById("root")!).render(<History />);
