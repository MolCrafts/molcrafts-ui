/** Standalone report document with independently themed preview embeds. */
import { mountPreviewHeader, mountPreviewNotice, type PreviewAction, type PreviewTheme } from "@molcrafts/ui/preview";
import { followSystemDocumentTheme } from "./document-theme";

followSystemDocumentTheme();

const log: string[] = [];
const record = (entry: string) => {
  log.push(entry);
  document.getElementById("log")!.textContent = log.join(",");
};

function actions(table: boolean, onTable: (next: boolean) => void, open?: () => void): PreviewAction[] {
  return [
    { kind: "button", id: "clear", label: "Clear", icon: "clear", group: "edit", mutates: true, run: () => record("clear") },
    { kind: "button", id: "fit", label: "Reset view", icon: "reset-view", group: "view", shortcut: "f", run: () => record("fit") },
    { kind: "button", id: "zoom-in", label: "Zoom in", icon: "zoom-in", group: "view", run: () => record("zoom-in") },
    ...(open ? [{ kind: "button", id: "open", label: "Open sample structure", icon: "open", group: "view", run: open } as const] : []),
    { kind: "toggle", id: "table", label: "Data table", icon: "table", group: "inspect", pressed: table, onToggle: onTable },
    {
      kind: "menu",
      id: "export",
      label: "Export",
      icon: "export",
      group: "export",
      items: [
        { id: "png", label: "PNG image", run: () => record("png") },
        { id: "svg", label: "SVG image", run: () => record("svg") },
      ],
    },
  ];
}

document.getElementById("root")!.innerHTML = `
  <main style="padding:24px">
    <h1 id="before" tabindex="-1">Embedded preview</h1>
    <p><output id="log" aria-label="Action log"></output></p>
    <section id="frame-dark" style="max-width:100%;width:640px"><div id="header-dark"></div>
      <div style="position:relative;height:120px"><div id="notice-dark" style="position:absolute;inset:0"></div></div></section>
    <section id="frame-light" style="max-width:100%;width:640px;margin-top:24px"><div id="header-light"></div></section>
    <section id="frame-narrow" style="width:300px;margin-top:24px"><div id="header-narrow"></div></section>
  </main>`;

function header(id: string, theme: PreviewTheme | undefined, title: string, meta?: string, open?: () => void) {
  let table = false;
  const mounted = mountPreviewHeader(
    document.getElementById(id)!,
    { mode: "readonly", product: "MolPlot", productMarkUrl: new URL("./molplot-mark.svg", import.meta.url).href, title, meta, actions: actions(table, toggle, open) },
    { theme },
  );
  function toggle(next: boolean) {
    table = next;
    record(`table:${next}`);
    mounted.update({ actions: actions(table, toggle, open) });
  }
  return mounted;
}

const dark = header("header-dark", "dark", "Bond lengths", undefined, () => notice.update({ kind: "ready" }));
const light = header("header-light", "light", "Angles", "674 atoms");
header("header-narrow", undefined, "Dihedral distribution after minimization");
const notice = mountPreviewNotice(document.getElementById("notice-dark")!, { kind: "loading", message: "Loading structure…" }, { theme: "dark" });

declare global {
  interface Window {
    preview: { dark: typeof dark; light: typeof light; notice: typeof notice };
  }
}
window.preview = { dark, light, notice };
