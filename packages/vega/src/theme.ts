import { useEffect, useState, type RefObject } from "react";

/** Interface colors and type sizes of the Fluent theme around a chart, resolved to values a canvas can draw. */
export interface ChartTheme {
  foreground: string;
  mutedForeground: string;
  background: string;
  border: string;
  /** The host accent for chart interface chrome. */
  primary: string;
  font: string;
  labelSize: number;
  titleSize: number;
}

/**
 * One hidden probe carries a Fluent token on each property. A change of any
 * token starts a transition on it, whatever caused the change: a new theme on
 * the provider, a nested provider, forced colors.
 */
const PROBE: Partial<CSSStyleDeclaration> = {
  position: "absolute",
  width: "0",
  height: "0",
  visibility: "hidden",
  pointerEvents: "none",
  color: "var(--colorNeutralForeground1)",
  textDecorationColor: "var(--colorNeutralForeground2)",
  backgroundColor: "var(--colorNeutralBackground1)",
  borderTopColor: "var(--colorNeutralStroke2)",
  outlineColor: "var(--colorCompoundBrandStroke)",
  fontSize: "var(--fontSizeBase200)",
  textIndent: "var(--fontSizeBase300)",
  transition: "all 1ms step-start",
};

/** Reads the Fluent theme that applies at the chart and follows its changes. */
export function useChartTheme(host: RefObject<HTMLElement | null>): ChartTheme | null {
  const [theme, setTheme] = useState<ChartTheme | null>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const probe = element.ownerDocument.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    Object.assign(probe.style, PROBE);
    element.append(probe);
    let frame = 0;
    const read = () => {
      const style = getComputedStyle(probe);
      const next: ChartTheme = {
        foreground: style.color,
        mutedForeground: style.textDecorationColor,
        background: style.backgroundColor,
        border: style.borderTopColor,
        primary: style.outlineColor,
        font: getComputedStyle(element).fontFamily,
        labelSize: Number.parseFloat(style.fontSize),
        titleSize: Number.parseFloat(style.textIndent),
      };
      setTheme(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(read); };
    probe.addEventListener("transitionrun", schedule);
    read();
    return () => {
      cancelAnimationFrame(frame);
      probe.removeEventListener("transitionrun", schedule);
      probe.remove();
    };
  }, [host]);
  return theme;
}
