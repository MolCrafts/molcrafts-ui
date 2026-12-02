/** Supply a complete sentence and at least one nonblank text block for Details. */
export type ErrorBarOptions = {
  sentence: string;
  dismiss?: () => void;
} & (
  | { explanation: string; detail?: string }
  | { explanation?: string; detail: string }
);

export function diagnosticText(detail = ""): string {
  return detail.split(/\r\n?|\n/).filter(line => line.trim()).join("\n");
}
