# Scientific publication presets

MolPlot owns the `molplot` and `molplot-paper` preset data in its `presets/` directory. The Vega package contains a generated snapshot for independent installation. With the MolPlot checkout beside this repository, run `node scripts/check-scienceplots-preset.mjs` to verify the snapshot. Use its `--write` flag to regenerate it after the source changes.

The `@molcrafts/ui-vega/preset` entry sizes a figure to its host and applies the chosen preset's palette, serif typography and line geometry. Scientific marks, domains and author legend choices survive preparation. Explicit author configuration overrides preset defaults. The native chart element calls the same preparation function as the publication stories. The React viewers take their default chrome from the host Fluent theme.
