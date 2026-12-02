import {
  Accordion, AccordionHeader, AccordionItem, AccordionPanel, MessageBar, MessageBarBody,
  makeStyles, tokens, typographyStyles,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  bar: {
    gridTemplateAreas: '"icon body details"',
    gridTemplateColumns: "auto minmax(0, 1fr) auto",
    gridTemplateRows: "auto",
    alignItems: "first baseline",
    paddingTop: tokens.spacingVerticalXS,
    paddingBottom: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    overflowWrap: "anywhere",
  },
  icon: { alignSelf: "start", minHeight: tokens.spacingVerticalXXXL },
  header: { gridArea: "details" },
  panel: { gridColumn: "2 / -1", minWidth: 0, margin: 0, marginTop: tokens.spacingVerticalXS },
  scrollRegion: {
    ...typographyStyles.caption1,
    display: "grid", rowGap: tokens.spacingVerticalXS,
    maxHeight: "8lh", overflowY: "auto", userSelect: "text",
  },
  explanation: typographyStyles.body1,
  technical: { fontFamily: tokens.fontFamilyMonospace, whiteSpace: "pre-wrap" },
});

export function ErrorBar({ sentence, explanation, detail }: { sentence: string; explanation?: string; detail: string }) {
  const styles = useStyles();
  return <Accordion collapsible>
    <AccordionItem value="details">
      <MessageBar intent="error" role="alert" layout="multiline" bottomReflowSpacer={null} icon={{ className: styles.icon }} className={styles.bar}>
        <MessageBarBody>{sentence}</MessageBarBody>
        <AccordionHeader className={styles.header} as="div" size="small" expandIconPosition="end">Details</AccordionHeader>
        <AccordionPanel className={styles.panel}>
          <div className={styles.scrollRegion}>
            {explanation?.trim() && <span className={styles.explanation}>{explanation.trim()}</span>}
            <code className={styles.technical}>{detail.split(/\r?\n/).filter(line => line.trim()).join("\n")}</code>
          </div>
        </AccordionPanel>
      </MessageBar>
    </AccordionItem>
  </Accordion>;
}
