import { Button, FluentProvider } from "@fluentui/react-components";
import { ErrorBar } from "@molcrafts/ui/react-error";
import { mountPreviewHeader, mountPreviewNotice } from "@molcrafts/ui/preview";
import { FluentShadowRoot } from "@molcrafts/ui/shadow";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { applyDocumentTheme, systemTheme } from "./src/document-theme";

const mode = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
const theme = systemTheme();
applyDocumentTheme(theme);

function Panel() {
  const [failed, setFailed] = useState(true);
  return <FluentProvider theme={theme}>
    {failed ? <ErrorBar sentence="Could not load measurements.csv."
      explanation="A column is missing from the file." detail="Missing column: absorbance"
      dismiss={() => setFailed(false)} /> : <p role="status">Measurement view restored.</p>}
  </FluentProvider>;
}

createRoot(document.getElementById("panel")!).render(<Panel />);

const header = mountPreviewHeader(document.getElementById("header")!, {
  product: "MolPlot", productMarkUrl: "./molplot-mark.svg", title: "Measurements", mode: "readonly",
  actions: [{
    kind: "menu", id: "units", label: "Units", icon: "style", group: "view",
    items: [{ id: "nm", label: "Nanometers", run: () => header.update({ meta: "Nanometers" }) }],
  }],
}, { theme: mode });

const notice = mountPreviewNotice(document.getElementById("notice")!, { kind: "loading" }, { theme: mode });
const controls = document.getElementById("controls")!.attachShadow({ mode: "open" });
createRoot(controls).render(
  <FluentShadowRoot root={controls} theme={theme}>
    <Button onClick={() => { header.destroy(); notice.destroy(); }}>Close preview</Button>
  </FluentShadowRoot>,
);
