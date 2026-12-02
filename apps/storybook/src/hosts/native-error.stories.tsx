import { createNativeErrorBar } from "@molcrafts/ui/native-error";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

export default { title: "Hosts/Native error" } satisfies Meta;
export const Dismissible: StoryObj = {
  render: () => <div ref={host => {
    if (!host) return;
    const bar = createNativeErrorBar({
      sentence: "Could not open measurements.csv.",
      explanation: "A column is missing from the file.",
      dismiss: () => bar.remove(),
    });
    host.append(bar);
    return () => bar.remove();
  }} />,
};
