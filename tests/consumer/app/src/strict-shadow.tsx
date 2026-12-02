import { RulerRegular } from "@fluentui/react-icons";
import { Tooltip, Button, FluentProvider, PortalMountNodeProvider, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from "@fluentui/react-components";
import { FluentShadowRoot } from "@molcrafts/ui/shadow";
import { dark } from "./brand";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { followSystemDocumentTheme } from "./document-theme";

followSystemDocumentTheme();

const page = document.getElementById("root")!;
function shadowHost(id: string) {
  const host = document.createElement("div");
  host.id = id;
  page.append(host);
  return host.attachShadow({ mode: "open" });
}
const first = shadowHost("first");
const second = shadowHost("second");
const container = document.createElement("div");
const app = createRoot(container);

function UnitMenu() {
  useEffect(() => {
    container.dataset.effectSetups = String(Number(container.dataset.effectSetups ?? 0) + 1);
  }, []);
  return <UnitMenuButton />;
}

function UnitMenuButton() {
  return <Menu>
    <Tooltip relationship="label" content="Choose units"><MenuTrigger disableButtonEnhancement><Button appearance="primary" aria-label="Choose units" icon={<RulerRegular />} /></MenuTrigger></Tooltip>
    <MenuPopover><MenuList><MenuItem>Nanometers</MenuItem></MenuList></MenuPopover>
  </Menu>;
}

function render(root: ShadowRoot) {
  root.append(container);
  app.render(<StrictMode><FluentShadowRoot root={root} theme={dark}><UnitMenu /></FluentShadowRoot></StrictMode>);
}
render(first);
// Move the same React tree to exercise a change of the root prop without a remount.
Object.assign(window, { shadowFixture: { move: () => render(second), unmount: () => app.unmount() } });

// The control for the upstream focus regression uses only Fluent's own providers.
const unassisted = shadowHost("fluent-menu");
const menuContainer = document.createElement("div");
const portalContainer = document.createElement("div");
unassisted.append(menuContainer, portalContainer);
createRoot(menuContainer).render(
  <FluentProvider theme={dark}>
    <PortalMountNodeProvider value={portalContainer}><UnitMenuButton /></PortalMountNodeProvider>
  </FluentProvider>,
);
