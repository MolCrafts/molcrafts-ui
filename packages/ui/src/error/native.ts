import { diagnosticText, type ErrorBarOptions } from "./content";
export type { ErrorBarOptions } from "./content";

// Inlined by Rslib from the pinned Fluent System Icons distribution.
declare const FLUENT_DIAMOND_DISMISS_20_FILLED: string;
declare const FLUENT_DISMISS_20_REGULAR: string;

// Text behavior of the diagnostic only. Fluent's message bar and accordion own the layout.
const styles = `
@scope {
  .body { overflow-wrap: anywhere; }
  svg { display: block; fill: currentColor; }
  code {
    display: block;
    font: var(--fontWeightRegular) var(--fontSizeBase200) / var(--lineHeightBase200) var(--fontFamilyMonospace);
    white-space: pre-wrap;
    user-select: text;
    max-height: 8lh;
    overflow-y: auto;
  }
}
`;

function icon(artwork: string) {
  const wrapper = document.createElement("span");
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.innerHTML = artwork;
  return wrapper;
}

/** Create a dismissible or persistent error in the host's current Fluent theme. */
export function createNativeErrorBar({ sentence, explanation, detail, dismiss }: ErrorBarOptions): HTMLElement {
  const bar = document.createElement("fluent-message-bar");
  void Promise.all([
    import("@fluentui/web-components/message-bar/define.js"),
    import("@fluentui/web-components/accordion/define.js"),
    import("@fluentui/web-components/accordion-item/define.js"),
    dismiss && import("@fluentui/web-components/button/define.js"),
  ]).then(() => {
    bar.setAttribute("intent", "error");
    bar.setAttribute("layout", "multiline");
    bar.setAttribute("role", "alert");
    const style = document.createElement("style");
    style.textContent = styles;
    const body = document.createElement("div");
    body.className = "body";
    const summary = document.createElement("span");
    summary.textContent = sentence;

    const accordion = document.createElement("fluent-accordion");
    const item = document.createElement("fluent-accordion-item");
    item.setAttribute("size", "small");
    item.setAttribute("block", "");
    const title = document.createElement("span");
    title.slot = "heading";
    title.textContent = "Details";
    item.append(title);
    if (explanation?.trim()) {
      const hint = document.createElement("div");
      hint.textContent = explanation.trim();
      item.append(hint);
    }
    const text = diagnosticText(detail);
    if (text) {
      const technical = document.createElement("code");
      technical.tabIndex = 0;
      technical.textContent = text;
      item.append(technical);
    }
    accordion.append(item);
    body.append(summary, accordion);
    const status = icon(FLUENT_DIAMOND_DISMISS_20_FILLED);
    status.slot = "icon";
    bar.append(style, status, body);
    if (dismiss) {
      const close = document.createElement("fluent-button");
      close.slot = "dismiss";
      close.setAttribute("appearance", "transparent");
      close.setAttribute("size", "small");
      close.setAttribute("icon-only", "");
      close.setAttribute("aria-label", "Dismiss");
      close.title = "Dismiss";
      close.append(icon(FLUENT_DISMISS_20_REGULAR));
      close.addEventListener("click", dismiss);
      bar.append(close);
    }
  });
  return bar;
}
