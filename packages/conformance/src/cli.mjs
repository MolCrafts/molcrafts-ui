#!/usr/bin/env node
import { parseArgs } from "node:util";
import { dirname, join } from "node:path";
import { check } from "./index.mjs";

const { positionals, values } = parseArgs({ allowPositionals: true, options: { help: { type: "boolean" } } });
if (values.help) {
  console.log("Usage: molcrafts-ui-conformance [ui-conformance.json ...]");
} else {
  for (const path of positionals.length ? positionals : ["ui-conformance.json"]) {
    const { findings } = await check(path);
    for (const { file, line, rule, message } of findings) {
      console.log(`${join(dirname(path), file)}:${line}  ${rule}  ${message}`);
    }
    console.log(`${path}: ${findings.length} findings`);
    if (findings.length) process.exitCode = 1;
  }
}
