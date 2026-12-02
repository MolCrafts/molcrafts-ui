import { Badge, FluentProvider, Subtitle2, Title2, makeStyles, tokens } from "@fluentui/react-components";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { applyDocumentTheme, subscribeToSystemTheme, systemTheme } from "./document-theme";
import { recordGroups } from "./status-records";

const useStyles = makeStyles({
  main: { padding: tokens.spacingHorizontalL, display: "grid", gap: tokens.spacingVerticalM },
  list: { display: "flex", flexWrap: "wrap", gap: tokens.spacingHorizontalS },
});

function StatusRecords() {
  const theme = useSyncExternalStore(subscribeToSystemTheme, systemTheme);
  const styles = useStyles();
  useLayoutEffect(() => applyDocumentTheme(theme), [theme]);
  return <FluentProvider theme={theme}>
    <main className={styles.main}>
      <Title2 as="h1">Record states</Title2>
      {recordGroups.map(({ title, states }) => <section key={title} aria-label={title}>
        <Subtitle2 as="h2">{title}</Subtitle2>
        <ul className={styles.list}>{states.map(({ word, color }) =>
          <li key={word}><Badge color={color}>{word}</Badge></li>)}</ul>
      </section>)}
    </main>
  </FluentProvider>;
}

createRoot(document.getElementById("root")!).render(<StatusRecords />);
