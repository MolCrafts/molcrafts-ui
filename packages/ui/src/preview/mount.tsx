/**
 * Mount the preview header and notice from code that is not React: the
 * `<molplot-chart>` element and the sketch board.
 *
 * Each mounts into a shadow root of the supplied host, so a docs page around
 * a chart keeps its own styles and the header keeps the Fluent ones.
 * Tooltips and menus open inside the same root. Nothing is loaded from the
 * caller: the mount brings its styles.
 */

import { light, dark } from "./brand";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { PreviewHeaderOptions, PreviewState } from "./contract";
import { FluentShadowRoot } from "../shadow";
import { PreviewHeader, PreviewNotice } from "./header";

export { previewFileName, type PreviewAction, type PreviewState } from "./contract";

export type PreviewTheme = "light" | "dark";

interface PreviewMountOptions {
  /** The host's color mode. Omit to follow the system preference. */
  theme?: PreviewTheme;
}

interface Mounted {
  /** Set the color mode; `undefined` returns to the system preference. */
  setTheme(theme: PreviewTheme | undefined): void;
  /** Unmount and remove everything the mount added to the host. */
  destroy(): void;
}

export interface MountedPreviewHeader extends Mounted {
  /** Update the product name or mark URL, title, reading or actions. The mode is fixed at mount. */
  update(next: Partial<Omit<PreviewHeaderOptions, "mode">>): void;
}

export interface MountedPreviewNotice extends Mounted {
  update(state: PreviewState): void;
}

function mountInShadow(host: HTMLElement, mount: PreviewMountOptions, view: () => ReactNode): Mounted & { render(): void } {
  const doc = host.ownerDocument;
  const win = doc.defaultView ?? window;
  const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  shadow.replaceChildren();
  const hostSheet = new win.CSSStyleSheet();
  // The `hidden` attribute must keep hiding the host.
  hostSheet.replaceSync(":host(:not([hidden])) { display: block; }");
  shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, hostSheet];
  const container = doc.createElement("div");
  shadow.append(container);
  const root = createRoot(container);
  const system = win.matchMedia("(prefers-color-scheme: dark)");
  let chosen = mount.theme;
  const render = () => {
    const isDark = chosen === undefined ? system.matches : chosen === "dark";
    container.style.colorScheme = isDark ? "dark" : "light";
    root.render(
      <FluentShadowRoot root={shadow} theme={isDark ? dark : light}>
        {view()}
      </FluentShadowRoot>,
    );
  };
  system.addEventListener("change", render);
  return {
    render,
    setTheme(theme) {
      chosen = theme;
      render();
    },
    destroy() {
      system.removeEventListener("change", render);
      root.unmount();
      shadow.replaceChildren();
      shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter((sheet) => sheet !== hostSheet);
    },
  };
}

export function mountPreviewHeader(host: HTMLElement, options: PreviewHeaderOptions, mount: PreviewMountOptions = {}): MountedPreviewHeader {
  let current = options;
  const mounted = mountInShadow(host, mount, () => <PreviewHeader {...current} />);
  mounted.render();
  return {
    update(next) {
      current = { ...current, ...next };
      mounted.render();
    },
    setTheme: mounted.setTheme,
    destroy: mounted.destroy,
  };
}

/** A centered notice for loading, empty and error states. `host` fills the canvas and is positioned. */
export function mountPreviewNotice(host: HTMLElement, state: PreviewState, mount: PreviewMountOptions = {}): MountedPreviewNotice {
  const initialHidden = host.getAttribute("hidden");
  let current = state;
  const mounted = mountInShadow(host, mount, () => <PreviewNotice state={current} />);
  const render = () => {
    host.hidden = current.kind === "ready";
    mounted.render();
  };
  render();
  return {
    update(next) {
      current = next;
      render();
    },
    setTheme: mounted.setTheme,
    destroy() {
      mounted.destroy();
      if (initialHidden === null) host.removeAttribute("hidden");
      else host.setAttribute("hidden", initialHidden);
    },
  };
}
