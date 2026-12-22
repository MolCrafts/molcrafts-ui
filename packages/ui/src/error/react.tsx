import {
  Accordion, AccordionHeader, AccordionItem, AccordionPanel, Button, MessageBar, MessageBarActions, MessageBarBody,
  Tooltip, makeStyles, tokens, typographyStyles,
} from "@fluentui/react-components";
import { DismissRegular } from "@fluentui/react-icons";
import { diagnosticText, type ErrorBarOptions } from "./content";
export type { ErrorBarOptions } from "./content";

// Text behavior of the diagnostic only. Fluent's MessageBar and Accordion own the layout.
const useStyles = makeStyles({
  body: { overflowWrap: "anywhere" },
  technical: {
    ...typographyStyles.caption1,
    fontFamily: tokens.fontFamilyMonospace,
    display: "block", whiteSpace: "pre-wrap", userSelect: "text",
    maxHeight: "8lh", overflowY: "auto",
  },
});

export function ErrorBar({ sentence, explanation, detail, dismiss }: ErrorBarOptions) {
  const styles = useStyles();
  const diagnostic = diagnosticText(detail);
  return <MessageBar intent="error" role="alert" layout="multiline">
    <MessageBarBody className={styles.body}>
      <span>{sentence}</span>
      <Accordion collapsible>
        <AccordionItem value="details">
          <AccordionHeader size="small">Details</AccordionHeader>
          <AccordionPanel>
            {explanation?.trim() && <div>{explanation.trim()}</div>}
            {diagnostic && <code tabIndex={0} className={styles.technical}>{diagnostic}</code>}
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </MessageBarBody>
    {dismiss && <MessageBarActions containerAction={<Tooltip content="Dismiss" relationship="label">
      <Button appearance="transparent" size="small" icon={<DismissRegular />} onClick={dismiss} />
    </Tooltip>} />}
  </MessageBar>;
}
