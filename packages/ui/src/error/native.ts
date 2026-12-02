import { diagnosticText, type ErrorBarOptions } from "./content";
export type { ErrorBarOptions } from "./content";

// Inlined by Rslib from the pinned Fluent System Icons distribution.
declare const FLUENT_DIAMOND_DISMISS_20_FILLED: string;
declare const FLUENT_CHEVRON_RIGHT_20_REGULAR: string;
declare const FLUENT_DISMISS_20_REGULAR: string;

const styles = `
@scope {
  :scope {
    grid-template: "icon body actions dismiss" auto / auto minmax(0, 1fr) 0 0;
    align-items: start;
    pointer-events: auto;
    text-align: start;
    white-space: normal;
    padding-block: var(--spacingVerticalXS);
    font: var(--fontWeightRegular) var(--fontSizeBase300) / var(--lineHeightBase300) var(--fontFamilyBase);
    color: var(--colorNeutralForeground1);
    background-color: var(--colorStatusDangerBackground1);
    border-color: var(--colorStatusDangerBorder1);
  }
  :scope > [slot="icon"] {
    display: grid;
    place-items: center;
    height: var(--spacingVerticalXXXL);
    color: var(--colorStatusDangerForeground1);
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: first baseline;
    overflow-wrap: anywhere;
  }
  .body > fluent-button { grid-area: 1 / 3; align-self: start; height: var(--spacingVerticalXXXL); }
  :scope svg { display: block; fill: currentColor; }
  .body > span { padding-inline-end: var(--spacingHorizontalM); }
  :scope fluent-accordion,
  :scope fluent-accordion-item { display: contents; }
  :scope fluent-accordion-item::part(heading) {
    grid-area: 1 / 2;
    height: auto;
    padding-inline: var(--spacingHorizontalM) var(--spacingHorizontalMNudge);
    line-height: var(--lineHeightBase300);
  }
  :scope fluent-accordion-item::part(button) {
    height: auto;
    min-height: var(--spacingVerticalXXXL);
  }
  :scope [slot^="marker-"] {
    grid-area: 1 / 3;
    align-self: center;
    height: auto;
    margin-inline-start: var(--spacingHorizontalS);
    padding: 0;
  }
  :scope [slot="marker-collapsed"] svg { transform: rotate(90deg); }
  :scope [slot="marker-expanded"] svg { transform: rotate(-90deg); }
  :scope fluent-accordion-item::part(content) {
    grid-column: 1 / -1;
    min-width: 0;
    margin: var(--spacingVerticalXS) 0 0;
    max-height: calc(8 * var(--lineHeightBase200));
    overflow-y: auto;
    user-select: text;
  }
  .diagnostic { display: grid; row-gap: var(--spacingVerticalXS); }
  :scope code {
    display: block;
    font: var(--fontWeightRegular) var(--fontSizeBase200) / var(--lineHeightBase200) var(--fontFamilyMonospace);
    white-space: pre-wrap;
  }
}
`;

function icon(artwork: string, slot?: string) {
  const wrapper = document.createElement("span");
  if (slot) wrapper.slot = slot;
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
    item.setAttribute("marker-position", "end");
    const title = document.createElement("span");
    title.slot = "heading";
    title.textContent = "Details";
    const diagnostic = document.createElement("div");
    diagnostic.className = "diagnostic";
    if (explanation?.trim()) {
      const hint = document.createElement("span");
      hint.textContent = explanation.trim();
      diagnostic.append(hint);
    }
    const text = diagnosticText(detail);
    if (text) {
      const technical = document.createElement("code");
      technical.textContent = text;
      diagnostic.append(technical);
    }
    item.append(title, icon(FLUENT_CHEVRON_RIGHT_20_REGULAR, "marker-collapsed"),
      icon(FLUENT_CHEVRON_RIGHT_20_REGULAR, "marker-expanded"), diagnostic);
    accordion.append(item);
    body.append(summary, accordion);
    if (dismiss) {
      const close = document.createElement("fluent-button");
      close.setAttribute("appearance", "transparent");
      close.setAttribute("size", "small");
      close.setAttribute("icon-only", "");
      close.setAttribute("aria-label", "Dismiss");
      close.title = "Dismiss";
      close.append(icon(FLUENT_DISMISS_20_REGULAR));
      close.addEventListener("click", dismiss);
      body.append(close);
    }
    bar.append(style, icon(FLUENT_DIAMOND_DISMISS_20_FILLED, "icon"), body);
  });
  return bar;
}
