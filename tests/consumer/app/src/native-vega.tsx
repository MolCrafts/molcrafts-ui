import { FluentProvider } from "@fluentui/react-components";
import { VegaView } from "@molcrafts/ui-vega";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { applyDocumentTheme, subscribeToSystemTheme, systemTheme } from "./document-theme";

function NativeChart() {
  const theme = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
  useLayoutEffect(() => applyDocumentTheme(theme), [theme]);
  return <FluentProvider theme={theme}>
    <VegaView label="Native only" spec={{ marks: [] }} />
  </FluentProvider>;
}

createRoot(document.getElementById("root")!).render(<NativeChart />);
