import {
  Accordion, AccordionHeader, AccordionItem, AccordionPanel, Button, MessageBar, MessageBarBody, Tooltip,
  makeStyles, tokens, typographyStyles,
} from "@fluentui/react-components";
import { Dismiss20Regular } from "@fluentui/react-icons";
import { diagnosticText, type ErrorBarOptions } from "./content";
export type { ErrorBarOptions } from "./content";

const useStyles = makeStyles({
  root: { minWidth: 0 },
  bar: {
    pointerEvents: "auto",
    textAlign: "start",
    whiteSpace: "normal",
    gridTemplateAreas: '"icon body details dismiss"',
    gridTemplateColumns: "auto minmax(0, 1fr) auto auto",
    gridTemplateRows: "auto",
    alignItems: "first baseline",
    paddingTop: tokens.spacingVerticalXS,
    paddingBottom: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    overflowWrap: "anywhere",
  },
  icon: { alignSelf: "start", minHeight: tokens.spacingVerticalXXXL },
  dismiss: { gridArea: "dismiss", alignSelf: "start", height: tokens.spacingVerticalXXXL },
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

export function ErrorBar({ sentence, explanation, detail, dismiss }: ErrorBarOptions) {
  const styles = useStyles();
  const diagnostic = diagnosticText(detail);
  return <Accordion collapsible className={styles.root}>
    <AccordionItem value="details">
      <MessageBar intent="error" role="alert" layout="multiline" bottomReflowSpacer={null} icon={{ className: styles.icon }} className={styles.bar}>
        <MessageBarBody>{sentence}</MessageBarBody>
        <AccordionHeader className={styles.header} as="div" size="small" expandIconPosition="end">Details</AccordionHeader>
        {dismiss && <Tooltip content="Dismiss" relationship="label">
          <Button size="small" appearance="transparent" aria-label="Dismiss" className={styles.dismiss} icon={<Dismiss20Regular />} onClick={dismiss} />
        </Tooltip>}
        <AccordionPanel className={styles.panel}>
          <div className={styles.scrollRegion}>
            {explanation?.trim() && <span className={styles.explanation}>{explanation.trim()}</span>}
            {diagnostic && <code className={styles.technical}>{diagnostic}</code>}
          </div>
        </AccordionPanel>
      </MessageBar>
    </AccordionItem>
  </Accordion>;
}
