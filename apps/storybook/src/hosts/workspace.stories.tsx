import { Body1, Button, Field, Textarea, makeStyles, tokens } from "@fluentui/react-components";
import { Workspace, type WorkspaceDocument, type WorkspaceHandle } from "@molcrafts/ui/workspace";
import { useCallback, useRef, useState } from "react";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

const useStyles = makeStyles({
  frame: { height: "32rem", display: "flex", flexDirection: "column", gap: tokens.spacingVerticalS },
  toolbar: { display: "flex", gap: tokens.spacingHorizontalS, padding: tokens.spacingHorizontalS },
  workspace: { flex: 1, minHeight: 0 },
  document: { padding: tokens.spacingHorizontalL, display: "grid", gap: tokens.spacingVerticalM, alignContent: "start" },
});

const initial: WorkspaceDocument[] = [
  { id: "sketch", title: "Sketch", closable: false },
  { id: "structure", title: "3D structure", opensBeside: { reference: "sketch" } },
  { id: "notes", title: "Notes.md" },
];

/**
 * A host that owns its documents: notes become dirty when edited and are
 * confirmed before they close, and the structure opens beside the sketch.
 */
function NotebookHost() {
  const styles = useStyles();
  const workspace = useRef<WorkspaceHandle>(null);
  const [documents, setDocuments] = useState(initial);
  const [notes, setNotes] = useState("Bond lengths are in Å.");
  const [pending, setPending] = useState<string | null>(null);
  const [tabs, setTabs] = useState(true);

  const renderDocument = useCallback((id: string) => {
    if (id === "notes") {
      return <div className={styles.document}>
        <Field label="Notes">
          <Textarea appearance="filled-darker" value={notes} onChange={(_, data) => {
            setNotes(data.value);
            setDocuments(docs => docs.map(doc => doc.id === "notes" ? { ...doc, dirty: true } : doc));
          }} />
        </Field>
      </div>;
    }
    return <div className={styles.document}><Body1>{id === "sketch" ? "A 2D drawing of the molecule." : "The same molecule in 3D."}</Body1></div>;
  }, [notes, styles.document]);

  const close = (id: string) => {
    if (documents.find(doc => doc.id === id)?.dirty) setPending(id);
    else setDocuments(docs => docs.filter(doc => doc.id !== id));
  };

  return <div className={styles.frame}>
    <div className={styles.toolbar}>
      {pending && <>
        <Body1>Discard changes to {pending}?</Body1>
        <Button appearance="primary" onClick={() => { setDocuments(docs => docs.filter(doc => doc.id !== pending)); setPending(null); }}>Discard</Button>
        <Button onClick={() => setPending(null)}>Keep</Button>
      </>}
      {!pending && <>
        <Button onClick={() => setDocuments(initial)}>Reopen all</Button>
        <Button onClick={() => workspace.current?.placeBeside("notes", "sketch", "below")}>Notes below the sketch</Button>
        <Button onClick={() => setTabs(shown => !shown)}>{tabs ? "Hide tabs" : "Show tabs"}</Button>
      </>}
    </div>
    <div className={styles.workspace}>
      <Workspace ref={workspace} aria-label="Documents" documents={documents} renderDocument={renderDocument} onCloseRequest={close} tabs={tabs} />
    </div>
  </div>;
}

export default { title: "Hosts/Workspace" } satisfies Meta;
export const SideBySide: StoryObj = { render: () => <NotebookHost /> };
