import { Body1, Button, Field, Textarea, makeStyles, tokens } from "@fluentui/react-components";
import { CubeRegular, DocumentTableRegular, DrawShapeRegular, NotepadRegular } from "@fluentui/react-icons";
import {
  Workspace, WorkspaceDocumentActions, type WorkspaceDocument, type WorkspaceHandle, type WorkspaceLayout,
} from "@molcrafts/ui/workspace";
import { useCallback, useRef, useState } from "react";
import type { Meta, StoryObj } from "storybook-react-rsbuild";

const useStyles = makeStyles({
  frame: { height: "32rem", display: "flex", flexDirection: "column", gap: tokens.spacingVerticalS },
  toolbar: { display: "flex", gap: tokens.spacingHorizontalS, padding: tokens.spacingHorizontalS },
  workspace: { flex: 1, minHeight: 0 },
  document: { padding: tokens.spacingHorizontalL, display: "grid", gap: tokens.spacingVerticalM, alignContent: "start" },
});

const initial: WorkspaceDocument[] = [
  { id: "sketch", title: "Sketch", icon: <DrawShapeRegular />, closable: false },
  { id: "structure", title: "3D structure", icon: <CubeRegular />, opensBeside: { reference: "sketch" } },
  { id: "notes", title: "Notes.md", icon: <NotepadRegular />, description: "Notes.md — lab notebook" },
];

/** A table opened as the preview tab, in the place of the preview before it. */
function preview(documents: readonly WorkspaceDocument[], title: string): WorkspaceDocument[] {
  if (documents.some(doc => doc.id === title)) return [...documents];
  const before = documents.find(doc => doc.preview);
  const table = { id: title, title, icon: <DocumentTableRegular />, preview: true, replaces: before?.id };
  return [...documents.filter(doc => doc !== before), table];
}

/**
 * A host that owns its documents: notes become dirty when edited and are
 * confirmed before they close, the structure opens beside the sketch, and a
 * table opens as a preview tab the next one replaces until it is kept.
 */
function NotebookHost() {
  const styles = useStyles();
  const workspace = useRef<WorkspaceHandle>(null);
  const [documents, setDocuments] = useState(initial);
  const [notes, setNotes] = useState("Bond lengths are in Å.");
  const [pending, setPending] = useState<string | null>(null);
  const [tabs, setTabs] = useState(true);
  /** A stored arrangement the workspace mounts with, as a host restores one on reload. */
  const [stored, setStored] = useState<WorkspaceLayout | undefined>();
  const [mounted, setMounted] = useState<{ layout?: WorkspaceLayout; mount: number }>({ mount: 0 });
  /** The documents the user brought to the front, most recent first. */
  const [recent, setRecent] = useState<string[]>([]);
  const bringForward = (id: string | undefined) => {
    if (id) setRecent(ids => [id, ...ids.filter(other => other !== id)]);
  };

  const renderDocument = useCallback((id: string) => {
    if (id === "notes") {
      return <div className={styles.document}>
        <WorkspaceDocumentActions>
          <Button size="small" onClick={() => setDocuments(docs => docs.map(doc => doc.id === "notes" ? { ...doc, dirty: false } : doc))}>Save notes</Button>
        </WorkspaceDocumentActions>
        <Field label="Notes">
          <Textarea appearance="filled-darker" value={notes} onChange={(_, data) => {
            setNotes(data.value);
            setDocuments(docs => docs.map(doc => doc.id === "notes" ? { ...doc, dirty: true } : doc));
          }} />
        </Field>
      </div>;
    }
    const text = id === "sketch" ? "A 2D drawing of the molecule." : id === "structure" ? "The same molecule in 3D." : `The ${id} table.`;
    return <div className={styles.document}><Body1>{text}</Body1></div>;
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
        <Body1>Recently in front: {recent.join(", ") || "none"}</Body1>
        <Button onClick={() => setDocuments(docs => docs.filter(doc => doc.id !== "Angles.csv"))}>Close Angles.csv</Button>
        <Button onClick={() => setStored(workspace.current?.layout())}>Store this arrangement</Button>
        <Button onClick={() => setMounted(({ mount }) => ({ layout: stored, mount: mount + 1 }))}>Reopen the stored arrangement</Button>
        <Button onClick={() => setTabs(shown => !shown)}>{tabs ? "Hide tabs" : "Show tabs"}</Button>
        <Button onClick={() => { setDocuments(docs => preview(docs, "Bonds.csv")); bringForward("Bonds.csv"); }}>Preview Bonds.csv</Button>
        <Button onClick={() => { setDocuments(docs => preview(docs, "Angles.csv")); bringForward("Angles.csv"); }}>Preview Angles.csv</Button>
        <Button onClick={() => setDocuments(docs => docs.some(doc => doc.id === "Torsions.csv") ? docs : [...docs, { id: "Torsions.csv", title: "Torsions.csv", icon: <DocumentTableRegular /> }])}>
          Open Torsions.csv behind
        </Button>
      </>}
    </div>
    <div className={styles.workspace}>
      <Workspace
        key={mounted.mount} initialLayout={mounted.layout}
        ref={workspace} aria-label="Documents" documents={documents} renderDocument={renderDocument} onCloseRequest={close} tabs={tabs}
        activeId={recent[0]} onActiveChange={bringForward}
        onPinRequest={id => setDocuments(docs => docs.map(doc => doc.id === id ? { ...doc, preview: false } : doc))}
      />
    </div>
  </div>;
}

export default { title: "Hosts/Workspace" } satisfies Meta;
export const SideBySide: StoryObj = { render: () => <NotebookHost /> };
