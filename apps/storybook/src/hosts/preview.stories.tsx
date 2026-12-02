import { ErrorFrame, revealDetails, unknownColumn } from "../error-example";
import { useEffect, useRef, useState } from "react";
import { mountPreviewHeader, mountPreviewNotice, type MountedPreviewHeader, type PreviewTheme } from "@molcrafts/ui/preview";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@fluentui/react-components";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

function Embed({ theme }: { theme: PreviewTheme }) {
  const host = useRef<HTMLDivElement>(null);
  const mounted = useRef<MountedPreviewHeader | null>(null);
  const [table, setTable] = useState(false);
  useEffect(() => {
    const header = mountPreviewHeader(host.current!, {
      title: "Bond lengths", product: "MolPlot", productMarkUrl: new URL("../../../../tests/consumer/app/src/molplot-mark.svg", import.meta.url).href, mode: "readonly", actions: [],
    });
    mounted.current = header;
    return () => { mounted.current = null; header.destroy(); };
  }, []);
  useEffect(() => mounted.current?.setTheme(theme), [theme]);
  useEffect(() => {
    mounted.current?.update({ actions: [{ id: "table", kind: "toggle", group: "inspect", icon: "table",
      label: "Data table", pressed: table, onToggle: setTable }] });
  }, [table]);
  return <section aria-label="Bond length preview"><div ref={host} />
    {table && <Table><caption>Bond lengths</caption>
      <TableHeader><TableRow><TableHeaderCell scope="col">Bond</TableHeaderCell><TableHeaderCell scope="col">Length (Å)</TableHeaderCell></TableRow></TableHeader>
      <TableBody><TableRow><TableCell role="rowheader">C–H</TableCell><TableCell>1.09</TableCell></TableRow></TableBody></Table>}
  </section>;
}
export default { title: "Hosts/Embedded preview" } satisfies Meta;
export const Inspect: StoryObj = { render: (_, { globals }) => <Embed theme={globals.theme} /> };

function FailedPreview({ theme }: { theme: PreviewTheme }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const notice = mountPreviewNotice(host.current!, {
      kind: "error", message: "Could not open measurements.csv.",
      explanation: "The intensity column was missing from the file.",
      detail: "Unknown column: " + unknownColumn,
    }, { theme });
    return () => notice.destroy();
  }, [theme]);
  return <ErrorFrame><Embed theme={theme} /><div data-preview-notice ref={host} style={{ position: "relative", height: "14rem" }} /></ErrorFrame>;
}
export const ErrorState: StoryObj = { name: "Error state", parameters: { layout: "padded" },
  render: (_, { globals }) => <FailedPreview theme={globals.theme} /> };
export const ErrorDetails: StoryObj = { ...ErrorState, name: "Error details", play: revealDetails };
