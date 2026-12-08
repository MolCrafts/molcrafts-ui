import "@molcrafts/ui/shadow";
import { FluentProvider } from "@fluentui/react-components";
import { dark, light } from "../../../tests/consumer/app/src/brand";
import { applyDocumentTheme, subscribeToSystemTheme, systemTheme } from "../../../tests/consumer/app/src/document-theme";
import { useLayoutEffect, useSyncExternalStore } from "react";
import type { Preview } from "storybook-react-rsbuild";

const preview: Preview = {
  initialGlobals: {
    theme: "system",
    // Playwright owns automatic scans. The addon panel can still run a scan on request.
    a11y: { manual: true },
  },
  globalTypes: {
    theme: { description: "Theme", toolbar: { icon: "circlehollow", items: ["System", "Light", "Dark"].map(title => ({ title, value: title.toLowerCase() })), dynamicTitle: false } },
  },
  parameters: { layout: "fullscreen" },
  decorators: [(Story, context) => {
    const system = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
    const theme = context.globals.theme === "system" ? system : context.globals.theme === "dark" ? dark : light;
    const mode = theme === dark ? "dark" : "light";
    useLayoutEffect(() => applyDocumentTheme(theme), [theme]);
    return (
      <FluentProvider theme={theme}
        data-color-mode={mode}>
        <Story globals={{ ...context.globals, theme: mode }} />
      </FluentProvider>
    );
  }],
};
export default preview;
