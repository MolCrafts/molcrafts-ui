import { RulerRegular, InfoRegular } from "@fluentui/react-icons";
import { Tooltip, Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle,
  DialogTrigger, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from "@fluentui/react-components";
import { dark as darkTheme, light } from "../../../../tests/consumer/app/src/brand";
import { FluentShadowRoot } from "@molcrafts/ui/shadow";
import { StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

function ShadowHost({ dark }: { dark: boolean }) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const [unit, setUnit] = useState("Å");
  return <div data-testid="shadow-host" ref={host => { if (host) setRoot(host.shadowRoot ?? host.attachShadow({ mode: "open" })); }}>
    {root && createPortal(<FluentShadowRoot root={root} theme={dark ? darkTheme : light}>
      <Menu><Tooltip relationship="label" content={`Units (${unit})`}><MenuTrigger disableButtonEnhancement><Button appearance="primary" aria-label={`Units (${unit})`} icon={<RulerRegular />} /></MenuTrigger></Tooltip>
        <MenuPopover><MenuList><MenuItem onClick={() => setUnit("Å")}>Ångströms</MenuItem>
          <MenuItem onClick={() => setUnit("nm")}>Nanometers</MenuItem></MenuList></MenuPopover>
      </Menu>
      <Dialog><Tooltip relationship="label" content="Figure details"><DialogTrigger disableButtonEnhancement><Button aria-label="Figure details" icon={<InfoRegular />} /></DialogTrigger></Tooltip>
        <DialogSurface><DialogBody><DialogTitle>Figure details</DialogTitle>
          <DialogContent><p>Bond lengths are displayed in {unit}.</p></DialogContent>
          <DialogActions><DialogTrigger disableButtonEnhancement><Button>Close</Button></DialogTrigger></DialogActions>
        </DialogBody></DialogSurface>
      </Dialog>
    </FluentShadowRoot>, root)}
  </div>;
}
export default { title: "Hosts/Shadow root" } satisfies Meta;
export const Overlays: StoryObj = { render: (_, { globals }) => <ShadowHost dark={globals.theme === "dark"} /> };
export const StrictModeOverlays: StoryObj = {
  render: (_, { globals }) => <StrictMode><ShadowHost dark={globals.theme === "dark"} /></StrictMode>,
};
