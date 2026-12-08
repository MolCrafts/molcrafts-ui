import { Body1 } from "@fluentui/react-components";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

// The Node entry @molcrafts/ui-conformance checks this app in .storybook/conformance-report.mjs.
export default { title: "Conformance/Storybook source" } satisfies Meta;
export const Report: StoryObj = { render: () => <Body1>{process.env.STORYBOOK_CONFORMANCE_REPORT}</Body1> };
