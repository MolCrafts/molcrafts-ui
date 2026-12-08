import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "storybook-react-rsbuild";
import { Toolbar, ToolbarButton } from "@fluentui/react-components";
import { VegaView } from "@molcrafts/ui-vega";
import { ErrorFrame, invalidSignal, revealDetails } from "../error-example";
import { FIGURE_HEIGHT, FIGURE_WIDTH } from "./figures/acs";
import { scatter } from "./figures/pairwise";

const meta = {
  title: "Charts/VegaView",
  component: VegaView,
  tags: ["autodocs"],
  args: {
    label: "Absorbance versus concentration",
    spec: scatter,
    width: FIGURE_WIDTH,
    height: FIGURE_HEIGHT,
  },
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component: 'import { VegaView } from "@molcrafts/ui-vega". Pass an official Vega spec, or spec(theme) for themed chart chrome. Only trusted specs: this viewer is not a sandbox. This page is the only one that shows the figure title, caption, and states. Charts/Plot types shows each figure alone, named after the Matplotlib plot-types gallery. label is the visible figure title. description is the caption, shown once the chart is ready and hidden while loading, empty, or failed. viewRef exposes exportSVG.',
      },
    },
  },
  argTypes: {
    label: { description: "Required figure title. Visible above the plot and used as the accessible name." },
    labelHidden: { description: "Keeps label as the accessible name without drawing it. Use when the page already titles the figure." },
    description: { description: "Caption, visible once the chart is ready. Hidden during loading, empty, and error. Also linked with aria-describedby." },
    spec: { description: "Official Vega spec, or a stable (theme) => spec factory. Trusted specs only. This viewer is not a sandbox.", control: false },
    height: { description: "Plot height in CSS pixels. The frame grows when a status message needs more room. Default 240." },
    width: { description: "Plot width in CSS pixels. Omit it to follow the container." },
    renderer: { description: "svg (default) or canvas. Canvas paints tick labels into the bitmap.", control: "select", options: ["svg", "canvas"] },
    loading: { description: "Replaces the plot with the loading status and disposes the current view." },
    data: { description: "Named data tables applied in place. Removed keys are not cleared.", control: false },
    signals: { description: "Named signal values applied in place.", control: false },
    signalNames: { description: "Signals reported through onSignalChange.", control: false },
    onSignalChange: { control: false },
    onReady: { description: "Receives the official Vega View once the chart is ready.", control: false },
    onError: { description: "Receives the same Error shown in the alert.", control: false },
    viewRef: { description: "exportSVG. Methods reject before ready.", control: false },
  },
} satisfies Meta<typeof VegaView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Title: Story = {};

export const TitleAndCaption: Story = {
  name: "Title and caption",
  args: { description: "Absorbance of A and B rises linearly with concentration. The slope of A is 1.6 times the slope of B." },
};

export const HiddenTitle: Story = {
  name: "Hidden title",
  args: { labelHidden: true },
};

export const Canvas: Story = {
  args: { renderer: "canvas", description: "Canvas renderer. Tick labels are painted, not DOM text." },
};

export const Loading: Story = { args: { loading: true } };

function EmptySeries(args: ComponentProps<typeof VegaView>) {
  const [empty, setEmpty] = useState(true);
  return <VegaView {...args} empty={empty ? { density: "pane", message: "No measurements",
    action: { label: "Load sample series", run: () => setEmpty(false) } } : undefined} />;
}
export const Empty: Story = { render: args => <EmptySeries {...args} /> };

function InvalidSeries(args: ComponentProps<typeof VegaView>) {
  const [broken, setBroken] = useState(true);
  return <ErrorFrame><Toolbar aria-label="Chart data"><ToolbarButton onClick={() => setBroken(false)}>Load sample series</ToolbarButton></Toolbar>
    <VegaView {...args} width={undefined} spec={broken ? invalidSignal : args.spec} /></ErrorFrame>;
}
export const ErrorState: Story = { name: "Error state", parameters: { layout: "padded" }, render: args => <InvalidSeries {...args} /> };
export const ErrorDetails: Story = { ...ErrorState, name: "Error details", play: revealDetails };
