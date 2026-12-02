"use client";

import { useMemo } from "react";
import { VegaView, createChartConfig, type VegaViewProps, type VegaSpec, type ChartTheme } from "@molcrafts/ui-vega";
import type { TopLevelSpec, Config } from "vega-lite";
export type { TopLevelSpec as VegaLiteSpec } from "vega-lite";

/** Compiler loaded only by consumers invoking this optional adapter. */
export async function compileVegaLite(spec: TopLevelSpec): Promise<VegaSpec> {
  const { compile } = await import("vega-lite");
  return compile(spec).spec;
}
interface VegaLiteViewProps extends Omit<VegaViewProps, "spec"> {
  spec: TopLevelSpec | ((theme: ChartTheme) => TopLevelSpec);
}

export function VegaLiteView({ spec, ...props }: VegaLiteViewProps) {
  const resolveSpec = useMemo(() => (theme: ChartTheme) => {
    const source = typeof spec === "function" ? spec(theme) : spec;
    const defaults = createChartConfig(theme) as Config;
    const own = source.config;
    return compileVegaLite({ ...source, config: { ...defaults, ...own,
      axis: { ...defaults.axis, ...own?.axis },
      legend: { ...defaults.legend, ...own?.legend },
      title: { ...defaults.title, ...own?.title },
    } });
  }, [spec]);
  return <VegaView {...props} spec={resolveSpec} />;
}
