import { createNativeErrorBar } from "@molcrafts/ui/native-error";
import { knownPreset, prepareChartSpec } from "@molcrafts/ui-vega/preset";
import { mountVegaSvg, type MountedVegaView } from "@molcrafts/ui-vega/view";
import type { TopLevelSpec } from "vega-lite";

declare global {
  interface HTMLElementTagNameMap {
    "molcrafts-chart": HTMLElement & { openFile(): void };
  }
}

function installElementStyles(): void {
  const style = document.createElement("style");
  style.textContent = `
:where(molcrafts-chart) {
  display: block;
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
}
:where(molcrafts-chart) > :where(.molcrafts-chart__surface) {
  position: absolute;
  inset: 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
:where(molcrafts-chart) > :where(.molcrafts-chart__status) {
  position: absolute;
  inset: 0;
  z-index: 1;
  box-sizing: border-box;
  margin: 0;
  padding: var(--spacingHorizontalS);
  overflow: auto;
  color: inherit;
  font: inherit;
}
:where(molcrafts-chart[data-state="error"]) {
  height: auto;
  aspect-ratio: auto;
}
:where(molcrafts-chart[data-state="error"]) > :where(.molcrafts-chart__status) {
  position: relative;
  max-height: 100%;
}
:where(.molcrafts-chart__status) h2 {
  font-size: var(--fontSizeBase300);
  font-weight: var(--fontWeightSemibold);
}
`;
  document.head.appendChild(style);
}

function readSpec(raw: string | null | undefined): { spec: TopLevelSpec } | { spec: null; reason: "empty" | "invalid-json" } {
  if (!raw?.trim()) return { spec: null, reason: "empty" };
  try {
    const spec: TopLevelSpec = JSON.parse(raw);
    if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { spec: null, reason: "invalid-json" };
    return { spec };
  } catch {
    return { spec: null, reason: "invalid-json" };
  }
}

/** Inline values arrays that are present and empty. URL-backed data is not empty. */
function specHasEmptyValues(spec: TopLevelSpec): boolean {
  const data = spec.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const values = (data as { values?: unknown }).values;
  return Array.isArray(values) && values.length === 0;
}

/**
 * Register `<molcrafts-chart>`. Idempotent. A no-op without `customElements`,
 * so importing this module from Node does not touch the DOM.
 * The class is created inside the function so `extends HTMLElement` is not
 * evaluated during SSR.
 */
export function defineMolcraftsChart(): void {
  if (typeof customElements === "undefined" || typeof HTMLElement === "undefined") return;
  if (customElements.get("molcrafts-chart")) return;
  installElementStyles();

  class MolcraftsChartElement extends HTMLElement {
    static readonly observedAttributes = [
      "preset", "interactive", "aspect", "label", "label-hidden",
    ];

    private view: MountedVegaView | null = null;
    private readonly surface = document.createElement("div");
    private readonly status = document.createElement("div");
    private readonly resize = new ResizeObserver(() => this.schedule());
    private readonly content = new MutationObserver(records => {
      if (records.some(record => {
        if (record.target === this) {
          return [...record.addedNodes, ...record.removedNodes].some(node => node instanceof HTMLScriptElement);
        }
        const parent = record.target instanceof Element ? record.target : record.target.parentElement;
        return parent?.closest('script[type="application/json"]');
      })) this.schedule();
    });
    private fileRequest = 0;
    private frame: number | undefined;
    private generation = 0;

    connectedCallback(): void {
      this.setAttribute("role", "figure");
      this.surface.className = "molcrafts-chart__surface";
      this.surface.setAttribute("aria-hidden", "true");
      this.status.className = "molcrafts-chart__status";
      this.append(this.surface, this.status);
      this.content.observe(this, { childList: true, subtree: true, characterData: true });
      this.schedule();
    }

    disconnectedCallback(): void {
      this.fileRequest++;
      this.generation++;
      this.resize.disconnect();
      this.content.disconnect();
      if (this.frame !== undefined) cancelAnimationFrame(this.frame);
      this.frame = undefined;
      this.teardownView();
      this.surface.remove();
      this.status.remove();
    }

    attributeChangedCallback(): void {
      if (this.isConnected) this.schedule();
    }

    private schedule = (): void => {
      this.generation++;
      if (this.frame !== undefined) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = undefined;
        void this.render();
      });
    };

    /** Open the host’s chart-file picker from a user command. */
    openFile(): void {
      const request = ++this.fileRequest;
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          if (request !== this.fileRequest) return;
          let source = this.querySelector('script[type="application/json"]');
          if (!source) {
            source = Object.assign(document.createElement("script"), { type: "application/json" });
            this.append(source);
          }
          if (!knownPreset(this.getAttribute("preset"))) this.removeAttribute("preset");
          source.textContent = text;
        } catch (error) {
          if (request === this.fileRequest) this.fail(String(error));
        }
      };
      input.click();
    }

    private setStatus(state: "loading" | "ready" | "empty" | "error", message = ""): void {
      this.dataset.state = state;
      this.setAttribute("aria-busy", state === "loading" ? "true" : "false");
      this.status.removeAttribute("role");
      this.status.replaceChildren();
      if (state === "loading") {
        this.status.setAttribute("role", "status");
        void import("@fluentui/web-components/spinner/define.js");
        const spinner = document.createElement("fluent-spinner");
        spinner.setAttribute("size", "tiny");
        spinner.setAttribute("aria-hidden", "true");
        const text = document.createElement("div");
        text.textContent = message;
        this.status.append(spinner, text);
      }
      if (state === "error" || state === "empty") this.resize.disconnect();
      if (state === "empty") {
        const heading = document.createElement("h2");
        heading.textContent = "No chart data";
        void import("@fluentui/web-components/button/define.js");
        const open = document.createElement("fluent-button");
        open.textContent = "Open chart file";
        open.onclick = () => this.openFile();
        this.status.append(heading, open);
      }
      if (state === "error") {
        this.status.append(createNativeErrorBar({ sentence: `Could not display ${this.getAttribute("aria-label")}.`, detail: message }));
      }
      this.status.hidden = state === "ready";
      this.surface.hidden = state !== "ready";
    }

    private teardownView(): void {
      this.view?.finalize();
      this.view = null;
      this.surface.replaceChildren();
    }

    private async render(): Promise<void> {
      const generation = this.generation;
      const label = this.getAttribute("label")?.trim() || "Chart";
      this.setAttribute("aria-label", label);
      this.style.aspectRatio = this.getAttribute("aspect")?.replace(":", " / ") ?? "";
      const preset = knownPreset(this.getAttribute("preset"));
      if (!preset) {
        this.fail(`unknown chart preset "${this.getAttribute("preset")}"`);
        return;
      }
      const script = this.querySelector('script[type="application/json"]');
      const parsed = readSpec(script?.textContent);
      if (!parsed.spec) {
        const message = parsed.reason === "empty"
          ? "missing Vega-Lite JSON script"
          : "invalid Vega-Lite JSON";
        this.fail(message);
        return;
      }
      if (specHasEmptyValues(parsed.spec)) {
        this.teardownView();
        this.setStatus("empty");
        return;
      }
      this.resize.observe(this);
      const size = this.getBoundingClientRect();
      const style = getComputedStyle(this);
      const prepared = prepareChartSpec(parsed.spec, {
        preset, width: Math.round(size.width), height: Math.round(size.height),
        interactive: this.getAttribute("interactive") !== "false",
        hostFontPx: Number.parseFloat(style.fontSize),
        title: this.hasAttribute("label-hidden") ? null : this.getAttribute("label"),
      });
      this.setStatus("loading", "Loading chart…");
      try {
        const { compile } = await import("vega-lite");
        if (generation !== this.generation) return;
        const compiled = compile(prepared.spec).spec;
        this.teardownView();
        const view = mountVegaSvg(this.surface, compiled);
        this.view = view;
        await view.runAsync();
        if (generation !== this.generation) return;
        this.setStatus("ready");
      } catch (cause) {
        if (generation !== this.generation) return;
        const message = cause instanceof Error ? cause.message : String(cause);
        this.fail(message);
      }
    }

    private fail(message: string): void {
      this.teardownView();
      this.setStatus("error", message);
    }
  }

  customElements.define("molcrafts-chart", MolcraftsChartElement);
}
