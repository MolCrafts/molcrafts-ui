import { ErrorFrame, revealDetails, unknownColumn } from "../error-example";
import { createElement, useEffect, useState } from "react";
import { defineMolcraftsChart } from "@molcrafts/ui-vega-lite/element";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

const spec = JSON.stringify({ data: { values: [{ sample: "A", yield: 72 }, { sample: "B", yield: 85 }] },
  mark: "bar", encoding: { x: { field: "sample", type: "nominal" }, y: { field: "yield", type: "quantitative", title: "Yield (%)" } } });

function Element({ bundle, preset = "molplot" }: { bundle: boolean; preset?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (bundle) void import("@molcrafts/ui-vega-lite/browser.js").then(() => setReady(true));
    else { defineMolcraftsChart(); setReady(true); }
  }, [bundle]);
  return <>{ready && createElement("molcrafts-chart", {
    preset, label: "Catalyst yield", "aria-describedby": preset === "molplot" ? "yield-summary" : undefined,
  }, <script type="application/json">{spec}</script>)}{preset === "molplot" && <p id="yield-summary">Catalyst A yielded 72% and catalyst B yielded 85%.</p>}</>;
}
export default { title: "Charts/Chart element" } satisfies Meta;
export const Registration: StoryObj = { render: () => <Element bundle={false} /> };
export const BrowserBundle: StoryObj = { render: () => <Element bundle /> };

export const ErrorState: StoryObj = { name: "Error state", parameters: { layout: "padded" },
  render: () => <ErrorFrame><Element bundle={false} preset={unknownColumn} /></ErrorFrame> };
export const ErrorDetails: StoryObj = { ...ErrorState, name: "Error details", play: revealDetails };
