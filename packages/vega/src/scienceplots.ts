import { molplotPresets } from "./preset.generated";

/** Vega-Lite top-level spec. The object is the authoring language. */
interface PresetSpec {
  config?: unknown;
  encoding?: unknown;
  layer?: unknown;
  params?: unknown;
  title?: unknown;
}

const VL_SCHEMA = "https://vega.github.io/schema/vega-lite/v6.json";

/** Paper design width. Preset type (about 9–12 px) is correct at this width. */
const DESIGN_WIDTH = 320;

export type PresetName = keyof typeof molplotPresets;

const DEFAULT_PRESET: PresetName = "molplot";

/**
 * Axis type: Times plus math fonts so τ, Å², and subscripts match paper figures.
 * Matches MolPlot's chart stack. Docs also embed this under the author config.
 */
const CHART_SERIF_STACK =
  "Times New Roman, Times, STIX Two Text, STIXGeneral, " +
  "Latin Modern Roman, 'Cambria Math', serif";

type ZoomChannel = "x" | "y";

/** Scale paper tick size toward the host body. Matches MolPlot `fontScaleForHost`. */
export function fontScaleForHost(width: number, bodyPx = 13): number {
  const paperTick = 9;
  const body = Number.isFinite(bodyPx) && bodyPx > 0 ? bodyPx : 13;
  const targetTick = body * 0.95;
  let scale = targetTick / paperTick;
  if (Number.isFinite(width) && width > 0) {
    const widthFactor = Math.min(1.1, Math.max(0.9, width / 560));
    scale *= widthFactor;
  }
  return Math.round(Math.min(1.85, Math.max(1.15, scale)) * 100) / 100;
}

export function knownPreset(value: string | null): PresetName | null {
  if (!value) return DEFAULT_PRESET;
  return Object.hasOwn(molplotPresets, value) ? value as PresetName : null;
}

function deepMerge(base: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const previous = out[key];
    if (
      value !== null && typeof value === "object" && !Array.isArray(value) &&
      previous !== null && typeof previous === "object" && !Array.isArray(previous)
    ) {
      out[key] = deepMerge(previous as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      out[key] = value;
    }
  }
  return out;
}

/** Scienceplots Vega-Lite config. Author config is merged later and wins. */
export function scienceplotsConfig(
  presetName: PresetName,
  fontScale: number,
): Record<string, unknown> {
  const preset = molplotPresets[presetName];
  const colors = preset.modes.light;
  const scale = Number.isFinite(fontScale) && fontScale > 0 ? fontScale : 1;
  const px = (size: number) => Math.round(size * scale * 10) / 10;
  const pad = Math.max(6, Math.round(4 * scale + 3));
  const serif = CHART_SERIF_STACK;
  const inkColor = colors.foreground;
  return {
    background: colors.figureFace,
    font: serif,
    padding: { left: pad, right: pad, top: pad, bottom: pad },
    axis: {
      labelColor: inkColor,
      titleColor: inkColor,
      tickColor: colors.tickColor,
      domainColor: colors.tickColor,
      gridColor: colors.gridColorSolid,
      gridWidth: 0.5,
      labelFontSize: px(preset.typography.size.tick),
      titleFontSize: px(preset.typography.size.label),
      labelFont: serif,
      titleFont: serif,
      titleFontStyle: "normal",
      labelFontStyle: "normal",
      titlePadding: Math.round(5 * scale + 2),
      labelPadding: Math.round(3 * scale + 1),
      grid: true,
      tickSize: Math.max(4, Math.round(3 * scale)),
      labelLimit: Math.round(200 * scale),
      titleLimit: Math.round(240 * scale),
      labelOverlap: true,
      labelFlush: true,
      // Nominal axes otherwise default to a vertical label.
      labelAngle: 0,
    },
    legend: {
      labelColor: inkColor,
      titleColor: inkColor,
      labelFontSize: px(preset.typography.size.legend),
      titleFontSize: px(preset.typography.size.legend),
      labelFont: serif,
      titleFont: serif,
      symbolType: "circle",
      titleLimit: Math.round(160 * scale),
      labelLimit: Math.round(140 * scale),
      padding: Math.round(3 * scale),
      offset: Math.round(4 * scale),
      rowPadding: Math.round(2 * scale),
      columnPadding: Math.round(6 * scale),
      symbolSize: Math.round(40 * scale),
    },
    title: {
      color: inkColor,
      fontSize: px(preset.typography.size.title),
      font: serif,
      fontWeight: 600,
      fontStyle: "normal",
    },
    text: {
      font: serif,
      fontSize: px(preset.typography.size.label),
      color: inkColor,
      fontStyle: "normal",
    },
    view: { stroke: null, continuousWidth: DESIGN_WIDTH, continuousHeight: 200 },
    mark: { color: preset.palette.defaultColor },
    line: { strokeWidth: preset.geometry.lineWidth, color: preset.palette.defaultColor },
    point: { size: preset.geometry.markerSize * preset.geometry.markerSize },
    range: {
      category: [...preset.palette.categorical],
      ramp: { scheme: preset.palette.sequential },
      diverging: { scheme: preset.palette.diverging },
    },
  };
}

function interactionParams(channels: ZoomChannel[]): Record<string, unknown>[] {
  return channels.map((channel) => ({
    name: channel === "x" ? "zoomX" : "zoomY",
    select: {
      type: "interval",
      encodings: [channel],
      // Shift+wheel zooms. Axis-gutter flag stamping stays in MolPlot's editor chart.
      zoom: `view:wheel![event.shiftKey]`,
    },
    bind: "scales",
  }));
}

function mergeZoomParams(existing: unknown, zoom: Record<string, unknown>[]): unknown[] {
  const names = new Set(zoom.map((param) => param.name));
  const kept: unknown[] = [];
  if (Array.isArray(existing)) {
    for (const param of existing) {
      const name = param && typeof param === "object" && "name" in param ? String((param as { name: unknown }).name) : "";
      if (name && names.has(name)) continue;
      kept.push(param);
    }
  }
  return [...kept, ...zoom];
}

function continuousChannels(spec: PresetSpec): ZoomChannel[] {
  const top = spec.encoding as Record<string, { type?: string; field?: string } | undefined> | undefined;
  const layers = Array.isArray(spec.layer)
    ? (spec.layer as { encoding?: Record<string, { type?: string; field?: string }> }[])
    : [];
  const layerEncoding = layers.find((layer) => layer?.encoding)?.encoding;
  return (["x", "y"] as const).filter((channel) => {
    const type = top?.[channel]?.type ?? layerEncoding?.[channel]?.type;
    return type === "quantitative" || type === "temporal";
  });
}

/** Merge the scienceplots preset under the author spec. Author marks, domains, and config win. */
export function prepareChartSpec<T extends PresetSpec>(spec: T, options: {
  preset: PresetName;
  width: number;
  height: number;
  interactive: boolean;
  hostFontPx: number;
  title?: string | null;
}) {
  const scale = fontScaleForHost(options.width, options.hostFontPx);
  const baseConfig = scienceplotsConfig(options.preset, scale);
  const authorConfig = spec.config && typeof spec.config === "object"
    ? (spec.config as Record<string, unknown>)
    : null;
  const config = authorConfig ? deepMerge(baseConfig, authorConfig) : baseConfig;
  const base = {
    $schema: VL_SCHEMA,
    ...spec,
    width: options.width,
    height: options.height,
    autosize: { type: "fit", contains: "padding" } as const,
    config,
  };
  if (options.title && base.title == null) base.title = options.title;
  const channels = options.interactive ? continuousChannels(spec) : [];
  if (channels.length === 0) return { spec: base };
  const zoom = interactionParams(channels);
  const layers = Array.isArray(spec.layer) ? (spec.layer as Record<string, unknown>[]) : null;
  if (layers && layers.length > 0) {
    const nextLayers = layers.map((layer, index) => {
      if (index !== 0) return layer;
      return { ...layer, params: mergeZoomParams(layer.params, zoom) };
    });
    return { spec: { ...base, layer: nextLayers } };
  }
  return { spec: { ...base, params: mergeZoomParams(spec.params, zoom) } };
}
