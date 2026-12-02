import { ErrorBar } from "@molcrafts/ui/react-error";
import { useState } from "react";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

function DismissibleError() {
  const [visible, setVisible] = useState(true);
  return visible && <ErrorBar
    sentence="Could not open measurements.csv."
    explanation="A column is missing from the file."
    dismiss={() => setVisible(false)}
  />;
}
export default { title: "Hosts/React error" } satisfies Meta;
export const Dismissible: StoryObj = { render: () => <DismissibleError /> };
