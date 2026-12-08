import { waitFor } from "storybook/test";
import type { ReactNode } from "react";

// A generated column name is a single token in the parser's diagnostic.
export const unknownColumn = "absorbance_" + "ac31b209".repeat(16);
export const invalidSignal = { signals: [{ name: "result", update: unknownColumn + "()" }] };

export function ErrorFrame({ children }: { children: ReactNode }) {
  return <section style={{ width: "100%", maxWidth: "40rem", position: "relative" }}>{children}</section>;
}

export async function revealDetails({ canvasElement }: { canvasElement: HTMLElement }) {
  const control = await waitFor(() => {
    const item = canvasElement.querySelector<HTMLElement & { expanded: boolean }>("fluent-accordion-item:defined");
    if (item) return item;
    const root = canvasElement.querySelector("[data-preview-notice]")?.shadowRoot ?? canvasElement;
    const button = root.querySelector<HTMLButtonElement>('[role="alert"] button[aria-expanded]');
    if (!button) throw new Error("Waiting for the Details button");
    return button;
  });
  if (control instanceof HTMLButtonElement) control.click();
  else control.expanded = true;
}
