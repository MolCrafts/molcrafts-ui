import { useEffect, useRef } from "react";
import { mountVegaSvg } from "@molcrafts/ui-vega/view";
import { prepareChartSpec, type PresetName } from "@molcrafts/ui-vega/preset";
import { compileVegaLite, type VegaLiteSpec } from "@molcrafts/ui-vega-lite";
import { paperInk } from "./figures/acs";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

const spectrum = {
  data: { values: [{ wavelength: 410, intensity: 2 }, { wavelength: 450, intensity: 8 }, { wavelength: 490, intensity: 3 }] },
  mark: "line",
  encoding: {
    x: { field: "wavelength", type: "quantitative", title: "Wavelength (nm)", scale: { zero: false } },
    y: { field: "intensity", type: "quantitative", title: "Intensity (a.u.)" },
  },
} satisfies VegaLiteSpec;
// Scienceplots preserves the seven series colors. Dark outlines identify even the lightest marks on paper.
const references = {
  data: { values: Array.from("ABCDEFG", (sample, i) => ({ sample, recovery: [94, 92, 85, 97, 88, 90, 95][i] })) },
  mark: { type: "point", filled: true, opacity: 1, stroke: paperInk.foreground, strokeWidth: 1.5, size: 96 },
  encoding: {
    x: { field: "sample", type: "nominal", title: "Reference sample" },
    y: { field: "recovery", type: "quantitative", title: "Recovery (%)" },
    color: { field: "sample", type: "nominal", legend: null },
  },
} satisfies VegaLiteSpec;

function PublicationFigure({ preset, source = spectrum, label = "Emission spectrum",
  caption = "Emission peaks at 450 nm with an intensity of 8 a.u." }: {
  preset: PresetName; source?: VegaLiteSpec; label?: string; caption?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = host.current!;
    let active = true;
    let view: ReturnType<typeof mountVegaSvg> | undefined;
    const { spec } = prepareChartSpec<VegaLiteSpec>(source, {
      preset, width: 480, height: 300, hostFontPx: 14, interactive: false,
    });
    void compileVegaLite(spec).then(compiled => {
      if (!active) return;
      view = mountVegaSvg(container, compiled);
      return view.runAsync();
    });
    return () => { active = false; view?.finalize(); container.replaceChildren(); };
  }, [preset, source]);
  return <figure aria-label={label}><div aria-hidden="true" ref={host} />
    <figcaption>{caption}</figcaption></figure>;
}
export default { title: "Charts/Publication presets" } satisfies Meta;
export const MolPlot: StoryObj = { render: () => <PublicationFigure preset="molplot" /> };
export const Paper: StoryObj = { render: () => <PublicationFigure preset="molplot-paper" /> };
export const OutlinedSeries: StoryObj = { name: "Outlined series", render: () => <PublicationFigure preset="molplot"
  source={references} label="Reference recoveries" caption="Recovery ranges from 85% for sample C to 97% for sample D." /> };
