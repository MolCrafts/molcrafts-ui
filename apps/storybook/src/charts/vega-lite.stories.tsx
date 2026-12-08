import { ErrorFrame, revealDetails, unknownColumn } from "../error-example";
import { useState } from "react";
import type { Meta, StoryObj } from "storybook-react-rsbuild";
import { VegaLiteView, type VegaLiteSpec } from "@molcrafts/ui-vega-lite";
const spec: VegaLiteSpec = {
  autosize: { type: "fit", contains: "padding" },
  data: { values: [{ step: 1, value: 2 }, { step: 2, value: 4 }, { step: 3, value: 3 }] },
  mark: { type: "line", color: "steelblue", point: true, tooltip: true },
  encoding: { x: { field: "step", type: "quantitative" }, y: { field: "value", type: "quantitative" } },
};
const meta = { title: "Charts/VegaLiteView", component: VegaLiteView, tags: ["autodocs"], args: { label: "Trend measurements", description: "Values rise from 2 to 4, then fall to 3.", spec, height: 200 }, parameters: { layout: "padded" } } satisfies Meta<typeof VegaLiteView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Bar: Story = { args: { spec: { ...spec, mark: { type: "bar", color: "steelblue" } } } };
export const Sparkline: Story = { args: { height: 72, spec: { ...spec, encoding: { x: { field: "step", type: "quantitative", axis: null }, y: { field: "value", type: "quantitative", axis: null } } } } };
export const Loading: Story = { args: { loading: true } };
function FilteredTrend() {
  const [filtered, setFiltered] = useState(true);
  return <VegaLiteView {...meta.args} empty={filtered ? { density: "panel", message: "No measurements match the Overnight filter.", action: { label: "Clear filter", run: () => setFiltered(false) } } : undefined} />;
}
export const NoMatch: Story = { render: () => <FilteredTrend /> };

export const ErrorState: Story = { name: "Error state", render: () => <ErrorFrame>
  <VegaLiteView label="Trend measurements" spec={{ ...spec, transform: [{ calculate: unknownColumn + "()", as: "absorbance" }] }} />
</ErrorFrame> };
export const ErrorDetails: Story = { ...ErrorState, name: "Error details", play: revealDetails };
