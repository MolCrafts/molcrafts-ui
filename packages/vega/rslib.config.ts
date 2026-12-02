import { defineConfig } from "@rslib/core";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  // Compile the private shared error composition as a local module with host-resolved peers.
  tools: { rspack: { resolve: { symlinks: false } } },
  plugins: [pluginReact()],
  lib: [{ format: "esm", bundle: false, dts: true, outBase: "./src" }],
  source: { entry: { index: ["./src/**/*.ts", "./src/**/*.tsx"] } },
  output: { target: "web", distPath: { root: "dist" } },
});
