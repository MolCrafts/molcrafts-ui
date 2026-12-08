import { createCSSRuleFromTheme, type Theme } from "@fluentui/react-components";
import { light, dark } from "./brand";
import "./document.css";

/** One stylesheet per owned document. React returns the disposer from its layout effect. */
export function applyDocumentTheme(theme: Theme) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(createCSSRuleFromTheme("body", theme));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  return () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(item => item !== sheet);
  };
}

const systemMode = matchMedia("(prefers-color-scheme: dark)");
export const systemTheme = () => systemMode.matches ? dark : light;

export function subscribeToSystemTheme(change: () => void) {
  systemMode.addEventListener("change", change);
  return () => systemMode.removeEventListener("change", change);
}

/** The document owns this subscription for the lifetime of these standalone pages. */
export function followSystemDocumentTheme() {
  let dispose = applyDocumentTheme(systemTheme());
  subscribeToSystemTheme(() => {
    dispose();
    dispose = applyDocumentTheme(systemTheme());
  });
}
