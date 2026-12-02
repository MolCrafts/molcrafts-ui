import { ColorArea, ColorPicker, ColorSlider, Combobox, Dropdown, Field, FluentProvider, Input, Option, SearchBox, Select, SpinButton, Textarea,
  makeStyles, tokens } from "@fluentui/react-components";
import { setTheme } from "@fluentui/web-components/theme/set-theme.js";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { mountNativeFields } from "./native-fields";
import { systemTheme, subscribeToSystemTheme } from "./document-theme";

const useStyles = makeStyles({
  surface: { display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacingHorizontalL,
    padding: tokens.spacingHorizontalL },
});

function NativeFields({ appearance }: { appearance: "filled-darker" | "filled-lighter" }) {
  const messageId = useId();
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => mountNativeFields(host.current!, messageId, appearance), [messageId, appearance]);
  return <div ref={host} aria-label="Native fields" role="group" />;
}

function Fields() {
  const styles = useStyles();
  const [color, setColor] = useState({ h: 180, s: 0.6, v: 0.6 });
  const theme = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
  useLayoutEffect(() => { setTheme(theme); return () => setTheme(null); }, [theme]);
  return <FluentProvider theme={theme}><main>
    <h1>Measurement fields</h1>
    {[tokens.colorNeutralBackground1, tokens.colorNeutralBackground2, tokens.colorNeutralBackground3].map((surface, index) => {
      const appearance = index === 0 ? "filled-darker" : "filled-lighter";
      return <section key={surface} aria-label={`Surface ${index + 1}`} className={styles.surface} style={{ backgroundColor: surface }}>
        <Field label="Offset"><Input appearance="underline" contentBefore="X" contentAfter="Å" /></Field>
        <Field label="Series"><Combobox appearance="underline"><Option>Energy</Option></Combobox></Field>
        <Field label="Axis"><Dropdown appearance="underline"><Option>X</Option></Dropdown></Field>
        <Field label="Units"><Select appearance="underline"><option>Å</option></Select></Field>
        <Field label="Bins"><SpinButton appearance="underline" defaultValue={10} /></Field>
        <Field label="Filter"><SearchBox appearance="underline" /></Field>
        <Field label="Annotation"><Textarea appearance={appearance} placeholder="Describe the observation" /></Field>
        <Field label="Reference"><Input appearance="underline" disabled value="Origin" /></Field>
        <NativeFields appearance={appearance} />
      </section>;
    })}
    <fieldset><legend>Series color</legend>
      <ColorPicker color={color} onColorChange={(_, data) => setColor(data.color)}>
        <ColorArea inputX={{ "aria-label": "Saturation" }} inputY={{ "aria-label": "Brightness" }} />
        <ColorSlider aria-label="Hue" />
      </ColorPicker>
      <output aria-label="Selected color">{color.h}° · {Math.round(color.s * 100)}% · {Math.round(color.v * 100)}%</output>
    </fieldset>
  </main></FluentProvider>;
}
createRoot(document.getElementById("root")!).render(<Fields />);
