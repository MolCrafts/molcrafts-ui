import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { check } from "../src/index.mjs";

const MANIFEST = { dependencies: { "@fluentui/react-components": "9.75.3", "@fluentui/react-icons": "2.0.347" } };

/** Write a source tree with a lockfile and a configuration; return the rule identifiers found per file. */
async function run(files, config = {}, manifest = MANIFEST) {
  const dir = await mkdtemp(join(tmpdir(), "ui-conformance-"));
  try {
    const all = {
      "package.json": JSON.stringify(manifest, null, 2),
      "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
      "ui-conformance.json": JSON.stringify({ host: "react", roots: ["src"], ...config }),
      ...files,
    };
    for (const [name, text] of Object.entries(all)) {
      await mkdir(dirname(join(dir, name)), { recursive: true });
      await writeFile(join(dir, name), text);
    }
    await mkdir(join(dir, "src"), { recursive: true });
    const native = config.host === "native";
    const names = native ? ["web-components", "tokens"] : ["react-components", "react-theme"];
    const theme = { colorNeutralBackground1: "", colorNeutralForeground1: "", spacingHorizontalM: "", fontSizeBase300: "" };
    for (const name of names) {
      const packageDir = join(dir, "node_modules/@fluentui", name);
      await mkdir(packageDir, { recursive: true });
      await writeFile(join(packageDir, "index.js"), `exports.webLightTheme = ${JSON.stringify(theme)};`);
    }
    const { findings } = await check(join(dir, "ui-conformance.json"));
    return findings;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const rules = (findings) => findings.map((item) => item.rule);

test("a view built from Fluent controls, makeStyles and tokens has no finding", async () => {
  const findings = await run({
    "src/view.tsx": `
      import { Button, Field, Input, Tooltip, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
      import { AddRegular } from "@fluentui/react-icons";
      // A comment may mention "@molcrafts/ui", bg-red-500 and #fff.
      const useStyles = makeStyles({
        root: { display: "flex", columnGap: tokens.spacingHorizontalM, color: tokens.colorNeutralForeground1 },
        grid: { display: "grid", gridTemplateColumns: "240px 1fr", overflow: "hidden auto" },
      });
      export function View({ wide }: { wide: boolean }) {
        const styles = useStyles();
        return (
          <div className={mergeClasses(styles.root, wide && styles.grid)} style={{ width: wide ? 480 : 240 }}>
            <Field label="Cutoff (Å)"><Input appearance="underline" /></Field>
            <Tooltip content="Add" relationship="label"><Button icon={<AddRegular />} /></Tooltip>
            <Tooltip content="Add atom" relationship="description"><Button icon={<AddRegular />} aria-label="Add atom" /></Tooltip>
            <Button icon={<AddRegular />}>Add</Button>
            <a href="#section">Issue #123</a>
          </div>
        );
      }`,
  });
  assert.deepEqual(findings, []);
});

test("C1.1 another control kit, and a React host without Fluent", async () => {
  assert.deepEqual(rules(await run({ "src/a.tsx": 'import { Button } from "@mui/material";' })), ["C1.1"]);
  const missing = await run({ "src/a.ts": "export {};" }, {}, { dependencies: {} });
  assert.deepEqual(rules(missing), ["C1.1"]);
  assert.deepEqual(rules(await run({}, { host: "native" }, { dependencies: { "@fluentui/web-components": "3.2.5" } })), []);
});

test("C1.2 Fluent deep and unstable paths", async () => {
  const findings = await run({
    "src/a.ts": `
      import { x } from "@fluentui/react-components/unstable";
      import { y } from "@fluentui/react-button/lib/index";
      import "@fluentui/web-components/button.js";
      import { setTheme } from "@fluentui/web-components/theme/set-theme.js";`,
  });
  assert.deepEqual(rules(findings), ["C1.2", "C1.2"]);
});

test("C1.3 retired modules in imports, manifests and CSS", async () => {
  const findings = await run(
    {
      "src/a.tsx": `
        import { Button } from "@molcrafts/ui";
        import "@molcrafts/ui/styles.css";
        import { mountPreviewHeader } from "@molcrafts/ui/preview";
        import * as Dialog from "@radix-ui/react-dialog";
        import "clsx/lite";
        import "@molcrafts/ui/workflow";
        import "@molcrafts/ui-markdown";
        const lazy = () => import("cmdk");`,
      "src/app.css": '@import "tailwindcss";\n@import "@molcrafts/ui-tokens/tailwind.css";\n@theme { }\n.x { @apply flex; }',
    },
    { plainCss: { "src/app.css": "document rules" } },
    { dependencies: { ...MANIFEST.dependencies, tailwindcss: "^4.3.0", "@molcrafts/ui": "0.2.0" }, devDependencies: { "@tailwindcss/postcss": "^4.3.0" } },
  );
  assert.deepEqual(rules(findings), Array(13).fill("C1.3"));
  assert.ok(findings.every((item) => !item.message.includes("ui/preview")));
  assert.ok(!findings.some(item => item.file === "package.json" && item.message.endsWith("(@molcrafts/ui)")));
});

test("C1.4 Fluent versions are exact and a lockfile exists", async () => {
  const findings = await run({}, {}, { dependencies: { "@fluentui/react-components": "^9.75.3" }, peerDependencies: { "@fluentui/react-icons": "^2.0.0" } });
  assert.deepEqual(rules(findings), ["C1.4"]);
});

test("C1.5 a specialist library is declared with its reason", async () => {
  const source = { "src/a.tsx": 'import { Group } from "react-resizable-panels";' };
  assert.deepEqual(rules(await run(source)), ["C1.5"]);
  assert.deepEqual(rules(await run(source, { libraries: { "react-resizable-panels": "viewer and bottom panel split" } })), []);
});

test("C2.2 product code does not assign an official token", async () => {
  const findings = await run(
    { "src/a.css": ".root { --colorNeutralBackground1: var(--molvis-canvas); }", "src/b.ts": 'const s = { "--fontSizeBase300": "16px" };' },
    { plainCss: { "src/a.css": "viewer host" } },
  );
  assert.deepEqual(rules(findings), ["C2.2", "C2.2"]);
});

test("C3.1 utility classes and other styling systems", async () => {
  const findings = await run({
    "src/a.tsx": `
      import styled from "styled-components";
      export const A = () => <div className="flex items-center gap-2 text-muted-foreground" />;
      export const B = ({ on }) => <div className={cn("rounded-control", on && "bg-primary/10")} />;
      export const C = () => <div className="molvis-canvas" />;
      const classes = "absolute inset-0 hover:bg-muted";`,
  });
  assert.deepEqual(rules(findings), ["C3.1", "C3.1", "C3.1", "C3.1", "C3.1"]);
});

test("C3.2 a plain CSS file in a React host is declared; a native host needs no declaration", async () => {
  const css = { "src/host.css": "body { color: var(--colorNeutralForeground1); } :where(ol) { list-style: none; padding: 0; }" };
  assert.deepEqual(rules(await run(css)), ["C3.2"]);
  assert.deepEqual(rules(await run(css, { plainCss: { "src/host.css": "document rules" } })), []);
  assert.deepEqual(rules(await run(css, { host: "native" }, { dependencies: { "@fluentui/web-components": "3.2.5" } })), []);
});

test("C3.3 aliases of official tokens and specialist theme variables", async () => {
  const findings = await run(
    {
      "src/a.css": `
        .a { --molvis-panel-bg: var(--colorNeutralBackground1); }
        .b { --molvis-panel-width: 320px; width: var(--molvis-panel-width); }
        .c { color: var(--foreground); --accent: 1; }
        .d { --dv-background-color: var(--colorNeutralBackground1); }`,
      "src/b.tsx": 'const style = { color: "var(--muted-foreground)", background: "var(--colorNeutralBackground1)" };',
    },
    { plainCss: { "src/a.css": "viewer host" }, foreignProperties: { "--dv-": "dockview theme" } },
  );
  assert.deepEqual(rules(findings), ["C3.3"]);
  assert.deepEqual(findings.map(item => item.line), [2]);
});

test("C3.4 raw colors outside declared scientific data", async () => {
  const files = {
    "src/a.tsx": `
      const a = { color: "#fff", border: "1px solid #e5e5e5", background: "rgba(0, 0, 0, 0.4)", fill: "red" };
      const id = document.querySelector("#root-node");
      const note = "see issue #123";`,
    "src/a.css": "#main .x { color: #1a2b3c; background: white; }",
    "src/data/elements.ts": 'export const CPK = { H: "#ffffff", C: "#909090" };',
  };
  const config = { plainCss: { "src/a.css": "viewer host" }, scientificColor: { "src/data/**": "CPK element colors" } };
  const findings = await run(files, config);
  assert.deepEqual(findings.map((item) => `${item.file} ${item.message.replace("raw color ", "")}`), [
    "src/a.css #1a2b3c",
    "src/a.css white",
    "src/a.tsx #fff",
    "src/a.tsx #e5e5e5",
    "src/a.tsx rgba()",
    "src/a.tsx red",
  ]);
});

test("C3.4 reads style sheets embedded in scripts", async () => {
  const findings = await run({ "src/panel.ts": `
    const css = \`
      #loading.busy { background: rgba(0, 0, 0, .58); }
      #fade .spinner { border: 3px solid var(--colorNeutralStroke1); border-top-color: #4aa3ff; }
      .label { color: white; }
    \`;
    element.style.cssText = "position: fixed; color: #abc";
    const text = "Open: issue #123; then retry";` });
  assert.deepEqual(findings.map((item) => `${item.line} ${item.message.replace("raw color ", "")}`).sort(), [
    "3 rgba()", "4 #4aa3ff", "5 white", "7 #abc",
  ]);
});

test("C3.4 the declared brand ramp holds the product's brand colors", async () => {
  const files = { "src/theme/brand.ts": 'export const brand = { 10: "#020305", 80: "#0f6cbd", 160: "#cfe4fa" };' };
  assert.deepEqual(rules(await run(files)), ["C3.4", "C3.4", "C3.4"]);
  assert.deepEqual(rules(await run(files, { brand: "src/theme/brand.ts" })), ["C2.7"]);
});

test("C5.8 requires a name and a tooltip for locally composed icon buttons and tabs", async () => {
  const findings = await run({ "src/actions.tsx": `
    import { Button as Command, ToolbarButton, Tab, Tooltip, MenuTrigger } from "@fluentui/react-components";
    import { AddRegular } from "@fluentui/react-icons";
    export const view = <div>
      <Command icon={<AddRegular />} />
      <Tooltip content="Add" relationship="description"><ToolbarButton icon={<AddRegular />} /></Tooltip>
      <Tab aria-label="Data"><AddRegular /></Tab>
      <Tooltip content="" relationship="label"><Command icon={<AddRegular />} /></Tooltip>
      <Tooltip content="View" relationship="label"><MenuTrigger><Command icon={<AddRegular />} /></MenuTrigger></Tooltip>
      <Tooltip content="Data" relationship="label"><Tab icon={<AddRegular />} /></Tooltip>
      <Command icon={<AddRegular />}>Open file</Command>
      <Tooltip content="Data" relationship={relation}><Tab icon={<AddRegular />} /></Tooltip>
      <Command {...props} icon={<AddRegular />} />
      <HostTrigger><Command icon={<AddRegular />} /></HostTrigger>
    </div>;` });
  assert.deepEqual(findings.map(({ rule, line }) => [rule, line]), [5, 6, 7, 8].map(line => ["C5.8", line]));
});

test("C5.8 resolves namespaced JSX in JavaScript and checks literal names and help", async () => {
  const findings = await run({ "src/actions.js": `
    import * as F from "@fluentui/react-components";
    import * as Icons from "@fluentui/react-icons";
    export const view = <section>
      <F.Tab>{/* icon tab */}<Icons.DataRegular /></F.Tab>
      <F.Tooltip relationship="label" content={null}><F.Button icon={<Icons.AddRegular />} /></F.Tooltip>
      <F.Tooltip relationship="description" content="Add"><F.Button aria-label=" " icon={<Icons.AddRegular />} /></F.Tooltip>
      <F.Tooltip relationship="label" content="Data"><F.Tab icon={<Icons.DataRegular />} /></F.Tooltip>
    </section>;` });
  assert.deepEqual(findings.map(({ rule, line }) => [rule, line]), [5, 6, 7].map(line => ["C5.8", line]));
});

test("C6.1 only the official Fluent icons", async () => {
  assert.deepEqual(rules(await run({ "src/a.tsx": 'import { Plus } from "lucide-react";' })), ["C6.1"]);
});

test("tests, stories and declarations are outside the checked tree", async () => {
  const findings = await run({ "src/a.test.tsx": 'const c = "#fff";', "src/a.stories.tsx": 'const c = "#fff";', "src/gen/x.ts": 'const c = "#fff";' }, { ignore: ["src/gen/**"] });
  assert.deepEqual(findings, []);
  assert.deepEqual(rules(await run({ "src/a.stories.tsx": 'const c = "#fff";' }, { includeStories: true })), ["C3.4"]);
});

test("C1.3 reads JSONC path keys and targets in inherited and referenced projects, once per file", async () => {
  const findings = await run({
    "tsconfig.json": '{ // a solution\n "extends": ["./configs/base", "../shared"], "references": [{"path":"./view"}], }',
    "configs/base.json": '{"compilerOptions":{"paths":{"@molcrafts/ui-tokens/*":["./old/*"], "@preview":["@molcrafts/ui/preview"]}}}',
    "view/tsconfig.json": '{"extends":"../configs/base", "references":[{"path":"../tsconfig.json"}],"compilerOptions":{"paths":{"theme":["../node_modules/@molcrafts/ui-tokens"]}}}',
    "unrelated.json": '{"paths":{"cmdk":["unused"]}}',
  });
  assert.deepEqual(findings.map(f => [f.rule, f.file]), [
    ["C1.3", "configs/base.json"], ["C1.3", "view/tsconfig.json"],
  ]);
});

test("C1.3 checks static bundler and runner aliases without executing the config", async () => {
  const findings = await run({
    "build-config/webpack.config.cjs": 'const shared = { "cmdk$": "./old" }; module.exports = {resolve:{alias:{...shared, OK:"@molcrafts/ui/shadow"}}};',
    "vitest.config.mts": 'throw Error("never execute"); const keys = [{find: /^@molcrafts\\/ui-tokens$/, replacement: "./old"}] as const; export default defineConfig({resolve:{alias:keys}, docs:"clsx"});',
    "rsbuild.config.ts": 'export default { resolve: { alias: { control: require.resolve("@radix-ui/react-dialog") } } };',
    "jest.config.json": '{"moduleNameMapper":{"^@molcrafts/ui/utils$":"<rootDir>/unused"}}',
    "vite.config.ts": 'export default { resolve: { alias: { clsx: "./old" } }, note:"cmdk" };',
    "unrelated.ts": 'const alias = {"cmdk":"unused"};',
  });
  assert.deepEqual(findings.map(f => [f.rule, f.file]), ["build-config/webpack.config.cjs", "jest.config.json",
    "rsbuild.config.ts", "vite.config.ts", "vitest.config.mts"].map(file => ["C1.3", file]));
});

test("C1.3 follows custom tool configs and imported static alias tables and points to their definition", async () => {
  const findings = await run({
    "setup/config.mts": 'import { aliases } from "./paths"; export default {resolve:{alias:aliases}};',
    "setup/paths.ts": 'const removed = "@molcrafts/ui-tokens";\nexport const aliases = { [removed]: "./unused" };',
  }, {}, { ...MANIFEST, scripts: { build: "rsbuild build --config setup/config.mts" } });
  assert.deepEqual(findings.map(f => [f.rule, f.file, f.line]), [["C1.3", "setup/paths.ts", 1]]);
});

test("C1.3 checks a CommonJS alias table and a package tsconfig extended inside the root", async () => {
  const findings = await run({
    "jest.config.cjs": 'module.exports = {moduleNameMapper: require("./setup/names.cjs")};',
    "setup/names.cjs": 'module.exports = {"^cmdk$": "./unused"};',
    "tsconfig.json": '{"extends":"@project/settings/base"}',
    "node_modules/@project/settings/base.json": '{"compilerOptions":{"paths":{"@molcrafts/ui-tokens":["unused"]}}}',
  });
  assert.deepEqual(findings.map(f => [f.rule, f.file]), [
    ["C1.3", "node_modules/@project/settings/base.json"], ["C1.3", "setup/names.cjs"],
  ]);
});

test("C2.7 the declared brand matches the owner-approved ramp exactly", async () => {
  const doc = await readFile(new URL("../../../docs/design-constitution.md", import.meta.url), "utf8");
  const colors = doc.split("\n").find(line => line.startsWith("| Teal |")).match(/#[0-9a-f]{6}/g);
  assert.equal(colors.length, 16);
  const steps = colors.map((color, i) => `${(i + 1) * 10}: "${color}"`);
  const brand = "shared/theme.ts";
  const check = rows => run({ [brand]: `export const teal = { ${rows.join(", ")} } as const;` }, { brand });
  assert.deepEqual(await check(steps.toReversed()), []);
  for (const bad of [steps.slice(1), [...steps, steps[0]], [...steps.slice(1), '10: "#123456"'], [...steps.slice(1), "...other"]]) {
    assert.deepEqual(rules(await check(bad)), ["C2.7"]);
  }
  assert.deepEqual(rules(await run({}, { brand })), ["C2.7"]);
});

test("C2.7 checks theme construction and application, while stock tokens can be read", async () => {
  const result = await run({ "src/page.tsx": `import * as F from "@fluentui/react-components";
    import { webDarkTheme as stock, createDarkTheme as make } from "@fluentui/react-components";
    import { setTheme } from "@fluentui/web-components/theme/set-theme.js";
    const color = stock.colorNeutralForeground1;
    const dark = make(teal);
    const inherited = <F.FluentProvider theme={host.theme} />;
    const mixed = <F.FluentProvider theme={prefersDark ? stock : host.theme} />;
    setTheme(F.webLightTheme);` });
  assert.deepEqual(result.map(r => [r.rule, r.line]), [5, 7, 8].map(line => ["C2.7", line]));
});

test("C5.1 resolves JSX fields and applies the same underline in the bar and palette", async () => {
  const result = await run({ "src/fields.tsx": `
    import * as F from "@fluentui/react-components";
    import { Input as Quantity, Dropdown, SearchBox, SpinButton, Select, Textarea } from "@fluentui/react-components";
    const view = <section style={{backgroundColor: tokens.colorNeutralBackground2}}>
      <Quantity />
      <Dropdown appearance="outline" />
      <Select appearance="filled-darker" />
      <SpinButton appearance="underline" />
      <Textarea appearance="outline" />
      <F.Textarea appearance="filled-lighter" />
      <header><SearchBox aria-label="Search commands" appearance="underline" /></header>
      <header><F.Combobox aria-label="Search commands" appearance="filled-lighter" /></header>
      <F.SearchBox {...props} />
      <F.Input appearance={choice} />
      <F.Input {...props} appearance="outline" />
      <F.Input appearance="outline" {...props} />
      <UnknownInput appearance="outline" />
      <Input appearance="outline" />
      <main><F.Combobox aria-label="Search commands" appearance="underline" /></main>
      <header><F.SearchBox aria-labelledby={labelId} appearance="filled-lighter" /></header>
      <F.Badge appearance="outline">Ready</F.Badge>
      <Quantity appearance={cond ? "underline" : "outline"} />
      <Quantity {...{ appearance: "outline" }} />
      <Quantity appearance="underline" {...{ disabled: true }} />
      <header><F.Field label="Search commands"><F.SearchBox appearance="filled-lighter" /></F.Field></header>
      <main><F.Input appearance="filled-lighter" /></main>
    </section>;` });
  assert.deepEqual(result.map(r => [r.rule, r.line]), [5, 6, 7, 9, 12, 15, 20, 22, 23, 25, 26].map(line => ["C5.1", line]));
});

test("C5.1 checks native markup and HTML sinks, excluding comments, text and dynamic bindings", async () => {
  const result = await run({
    "src/panel.html": `<!-- <fluent-text-input> -->
      <fluent-text-input></fluent-text-input>
      <template><fluent-dropdown appearance="filled-lighter"></fluent-dropdown></template>
      <fluent-textarea appearance="filled-darker"></fluent-textarea>
      <script>const text = '<fluent-textarea>';</script>`,
    "src/view.ts": [
      'el.innerHTML = `<fluent-text-input appearance="outline"></fluent-text-input>`;',
      'el.insertAdjacentHTML("beforeend", "<fluent-dropdown></fluent-dropdown>");',
      'const tpl = html`<fluent-textarea appearance="underline"></fluent-textarea>`;',
      'el.innerHTML = `<fluent-text-input ${attributes}></fluent-text-input>`;',
      'el.innerHTML = `<fluent-textarea appearance="${mode}"></fluent-textarea>`;',
      'const docs = "<fluent-textarea></fluent-textarea>";',
    ].join("\n"),
  });
  assert.deepEqual(result.map(r => [r.rule, r.file, r.line]), [
    ["src/panel.html", 2], ["src/panel.html", 3], ["src/view.ts", 1], ["src/view.ts", 2], ["src/view.ts", 3],
  ].map(([file, line]) => ["C5.1", file, line]));
});

test("C5.1 follows literal DOM construction, writes, insertion and ownership transfer", async () => {
  const result = await run({ "src/native.ts": `
    function build(panel) {
      const field = document.createElement("fluent-text-input") as TextInput;
      panel.append(field);
      const notes = document.createElement("fluent-textarea");
      notes.setAttribute("appearance", "outline");
      panel.appendChild(notes);
      const axis = document.createElement("fluent-dropdown");
      axis.appearance = "transparent";
      panel.append(axis);
      panel.append(document.createElement("fluent-text-input"));
      const detached = document.createElement("fluent-text-input");
      configure(detached);
      panel.append(detached);
      const runtime = document.createElement(whichTag);
      runtime.appearance = style;
      const configured = Object.assign(document.createElement("fluent-text-input"), { appearance: "underline" });
      panel.append(configured);
      panel.append(Object.assign(document.createElement("fluent-dropdown"), { appearance: "outline" }));
      const filename = document.createElement("fluent-text-input");
      filename.setAttribute("placeholder", "Filename");
      panel.append(filename);
    }` });
  assert.deepEqual(result.map(r => [r.rule, r.line]), [3, 6, 11, 19, 20].map(line => ["C5.1", line]));
});

test("C1.1 rejects plain interactive form controls across host syntaxes", async () => {
  const result = await run({
    "src/panel.tsx": `import { createElement as h } from "react";
      const field = <input type="color" />;
      const notes = <textarea />;
      const select = h("select");
      const action = () => document.createElement("button");
      const draft = document.createElement("input");
      draft.type = "number";
      addField(draft);
      const file = document.createElement("input");
      file.type = "file";
      panel.append(file);
      file.click();
      function pick() {
        const picker = document.createElement("input");
        picker.type = "file";
        picker.onchange = () => load(picker.files[0]);
        picker.click();
      }`,
    "src/form.html": "<form><label>Offset<input></label><button>Apply</button></form>",
    "src/template.ts": [
      'function numberField(label) { return `<label>${label}<input type="number"></label>`; }',
      'panel.innerHTML = `<section>${numberField("Width")}</section>`;',
      'const copy = "<input type=number>";',
    ].join("\n"),
  });
  assert.deepEqual([...new Set(rules(result))], ["C1.1"]);
  assert.deepEqual(result.map(r => [r.file, r.line]), [
    ["src/form.html", 1], ["src/form.html", 1],
    ...[2, 3, 4, 5, 6, 9].map(line => ["src/panel.tsx", line]), ["src/template.ts", 1],
  ]);
});

test("C5.1 matches textarea fills to statically known neutral surfaces", async () => {
  const findings = await run({
    "src/view.tsx": `import { Textarea, tokens } from "@fluentui/react-components";
      const darkFill = <div style={{ backgroundColor: tokens.colorNeutralBackground1 }}><Textarea appearance="filled-lighter" /></div>;
      const lightFill = <div style={{ backgroundColor: tokens.colorNeutralBackground3 }}><Textarea appearance="filled-darker" /></div>;
      const external = <div className={surface}><Textarea appearance="filled-darker" /></div>;`,
    "src/native.html": '<section style="background:var(--colorNeutralBackground2)"><fluent-textarea appearance="filled-darker"></fluent-textarea></section>',
  });
  assert.deepEqual(findings.map(({ rule, file, line }) => [rule, file, line]), [
    ["C5.1", "src/native.html", 1], ["C5.1", "src/view.tsx", 2], ["C5.1", "src/view.tsx", 3],
  ]);
});

test("C1.1 detached file and directory pickers can configure selection and handle cancellation", async () => {
  const cases = {
    "directory-property": `picker.type = "file";
      picker.webkitdirectory = true;
      picker.onchange = () => openDirectory(picker.files);
      picker.oncancel = () => resolve(null);`,
    "directory-attribute": `picker.setAttribute("type", "file");
      picker.setAttribute("webkitdirectory", "");
      picker.addEventListener("change", () => openDirectory(picker.files));
      picker.addEventListener("cancel", () => resolve(null), { once: true });`,
    "filtered-files": `picker.type = "file";
      picker.multiple = true;
      picker.accept = formats;
      picker.onchange = () => openFiles(picker.files);`,
  };
  const files = Object.fromEntries(Object.entries(cases).map(([name, configure]) => [
    `src/${name}.js`, `function choose() { const picker = document.createElement("input"); ${configure} picker.click(); }`,
  ]));
  files["src/host.js"] = `function choose(host) {
    var picker = host.ownerDocument.createElement("input");
    picker.type = "file";
    picker.click();
  }`;
  files["src/options.js"] = `function choose() {
    const picker = Object.assign(document.createElement("input"), { type: "file", webkitdirectory: true });
    picker.oncancel = cancel;
    picker.click();
  }`;
  assert.deepEqual(await run(files), []);
});

test("C1.1 a picker must open as a file input and stay local, including inside handlers", async () => {
  const cases = [
    'picker.click(); document.body.appendChild(picker);',
    'picker.click(); return picker;',
    'prepare(picker); picker.click();',
    'picker.onchange = () => document.body.append(picker); picker.click();',
    'picker.setAttribute("type", "number"); picker.click();',
    'picker.removeAttribute("type"); picker.click();',
    'picker.setAttribute(attribute, value); picker.click();',
    'picker.click = handOff; picker.click();',
    'return picker.valueOf();',
    'picker.oncancel = onCancel;',
  ];
  const files = Object.fromEntries(cases.map((use, i) => [
    `src/case-${i}.js`, `function choose() { const picker = document.createElement("input"); picker.type = "file"; ${use} }`,
  ]));
  files["src/leaked.js"] = `function choose() {
    { var picker = document.createElement("input"); picker.type = "file"; picker.click(); }
    return picker;
  }`;
  files["src/before.js"] = 'function choose() { const picker = document.createElement("input"); picker.click(); picker.type = "file"; }';
  files["src/conditional.js"] = 'function choose() { const picker = document.createElement("input"); if (flag) picker.type = "file"; picker.click(); }';
  assert.deepEqual((await run(files)).map(({ file, rule }) => [file, rule]),
    Object.keys(files).sort().map(file => [file, "C1.1"]));
});
