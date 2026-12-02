import type { BadgeProps } from "@fluentui/react-components";

type State = { word: string; color: BadgeProps["color"] };

export const recordGroups: { title: string; states: State[] }[] = [
  { title: "MolAb runs", states: [
    { word: "Pending", color: "informative" }, { word: "Queued", color: "informative" },
    { word: "Running", color: "brand" }, { word: "Finalizing", color: "brand" },
    { word: "Succeeded", color: "success" }, { word: "Failed", color: "danger" },
    { word: "Cancelled", color: "subtle" }, { word: "Interrupted", color: "warning" },
  ] },
  { title: "CI test records", states: [
    { word: "Passed", color: "success" }, { word: "Failed", color: "danger" },
    { word: "No verdict", color: "subtle" }, { word: "Body unavailable", color: "warning" },
  ] },
];
