/**
 * Fluent UI inside a shadow root.
 *
 * `FluentProvider` writes its theme variables to the document head, and a
 * document style sheet does not reach a shadow tree. This host puts the theme
 * on `:host` through an adopted style sheet, renders Griffel into the shadow
 * root, keeps portals inside it and turns on shadow-aware focus management.
 * Unmounting removes every style sheet it adopted.
 */

import { createCSSRuleFromTheme, FluentProvider, PortalMountNodeProvider, RendererProvider, type Theme } from "@fluentui/react-components";
import { createShadowDOMRenderer } from "@griffel/shadow-dom";
import { type JSX, type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { getShadowDOMAPI, getTabster } from "tabster";

export interface FluentShadowRootProps {
  /** The shadow root that contains the React container. */
  root: ShadowRoot;
  theme: Theme;
  children: ReactNode;
}

type ShadowAwareWindow = Window & { __tabsterShadowDOMAPI?: unknown };

/**
 * Fluent creates one focus manager per window on its first render and reads
 * this global then, so the global is set when this module is evaluated: a
 * host that imports this entry statically has it in place before it renders.
 * A manager that already exists cannot be given shadow support afterwards.
 * A host that loads an embed lazily imports `@molcrafts/ui/shadow` from its
 * entry module.
 */
function enableShadowFocus(view: Window | null): void {
  const target = view as ShadowAwareWindow | null;
  if (!target || target.__tabsterShadowDOMAPI !== undefined) return;
  if (getTabster(target)) {
    console.warn(
      "@molcrafts/ui/shadow: Fluent rendered in this window before shadow-root focus support was enabled. " +
        'Arrow-key movement inside embedded previews is unavailable. Import "@molcrafts/ui/shadow" from the host entry module.',
    );
    return;
  }
  target.__tabsterShadowDOMAPI = getShadowDOMAPI();
}

if (typeof window !== "undefined") enableShadowFocus(window);

// Private to this shadow tree. The enclosing document owns its own base.
const shadowBase = `:host {
  font: var(--fontWeightRegular) var(--fontSizeBase300) / var(--lineHeightBase300) var(--fontFamilyBase);
  color: var(--colorNeutralForeground1);
  background-color: var(--colorNeutralBackground1);
}

:where(ol, ul, menu) {
  list-style: none;
  margin: 0;
  padding: 0;
}

:where(fieldset) {
  border: 0;
  margin: 0;
  padding: 0;
}

:where(dl, dd, p) {
  margin: 0;
}

:where(h1, h2, h3, h4, h5, h6) {
  font: inherit;
  margin: 0;
}
`;

export function FluentShadowRoot({ root, theme, children }: FluentShadowRootProps): JSX.Element {
  const targetDocument = root.ownerDocument;
  enableShadowFocus(targetDocument.defaultView);
  const renderer = useMemo(() => createShadowDOMRenderer(root), [root]);
  const [portals, setPortals] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const sheet = new (targetDocument.defaultView ?? window).CSSStyleSheet();
    sheet.replaceSync(createCSSRuleFromTheme(":host", theme) + shadowBase);
    root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets];
    return () => {
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter((item) => item !== sheet);
    };
  }, [root, theme, targetDocument]);

  useLayoutEffect(() => {
    // Griffel caches its rules across effect replays. Restore its sheets in bucket order.
    const otherSheets = () => {
      const owned = new Set<CSSStyleSheet>(renderer.adoptedStyleSheets);
      return root.adoptedStyleSheets.filter(sheet => !owned.has(sheet));
    };
    root.adoptedStyleSheets = [...otherSheets(), ...(renderer.adoptedStyleSheets ?? [])];
    return () => {
      // Read the live list: opening an overlay can create more sheets after setup.
      root.adoptedStyleSheets = otherSheets();
    };
  }, [root, renderer]);

  useEffect(() => {
    if (!portals) return;
    // Fluent Menu's useMenu checks targetDocument.activeElement on close. Inside a
    // shadow tree that is the host, so the popover containment check misses its item.
    // Remove this focus-return effect when the unassisted C8.3 browser test restores
    // the trigger. The test exercises the same upstream menu without this host.
    const openers = new Map<Node, HTMLElement>();
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node;
      const layer = Array.from(portals.children).find((child) => child.contains(target));
      if (!layer || openers.has(layer)) return;
      const from = event.relatedTarget;
      if (from instanceof HTMLElement && !layer.contains(from)) openers.set(layer, from);
    };
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const removed of record.removedNodes) {
          const opener = openers.get(removed);
          if (!opener) continue;
          openers.delete(removed);
          // Focus is lost when it is nowhere in this root and the page has not moved it elsewhere.
          const active = targetDocument.activeElement;
          const lost = root.activeElement === null && (active === null || active === targetDocument.body || active === root.host);
          if (lost && opener.isConnected) opener.focus();
        }
      }
    });
    root.addEventListener("focusin", onFocusIn as EventListener);
    observer.observe(portals, { childList: true });
    return () => {
      root.removeEventListener("focusin", onFocusIn as EventListener);
      observer.disconnect();
    };
  }, [root, portals, targetDocument]);

  return (
    <RendererProvider renderer={renderer} targetDocument={targetDocument}>
      <FluentProvider theme={theme} targetDocument={targetDocument}>
        <PortalMountNodeProvider value={portals ?? undefined}>{children}</PortalMountNodeProvider>
        <div ref={setPortals} />
      </FluentProvider>
    </RendererProvider>
  );
}
