import { fileURLToPath } from "node:url";
import { check } from "@molcrafts/ui-conformance";

const config = new URL("../ui-conformance.json", import.meta.url);
const { findings } = await check(fileURLToPath(config));
console.log(`Storybook has ${findings.length} conformance findings.`);
