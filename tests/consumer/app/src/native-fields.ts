import "@fluentui/web-components/field/define.js";
import "@fluentui/web-components/text-input/define.js";
import "@fluentui/web-components/textarea/define.js";
import "@fluentui/web-components/dropdown/define.js";
import type { Dropdown as NativeDropdown } from "@fluentui/web-components/dropdown/index.js";
import "@fluentui/web-components/listbox/define.js";
import "@fluentui/web-components/option/define.js";
import "@fluentui/web-components/button/define.js";
import type { TextInput } from "@fluentui/web-components/text-input/index.js";

function textField(label: string, messageId: string) {
  const field = document.createElement("fluent-field");
  const input = document.createElement("fluent-text-input") as TextInput;
  input.setAttribute("appearance", "underline");
  input.slot = "input";
  input.textContent = label;
  const message = document.createElement("span");
  message.id = messageId;
  message.slot = "message";
  message.setAttribute("role", "alert");
  field.append(input, message);

  function validate(error: string) {
    input.ariaInvalid = error ? "true" : "false";
    if (error) input.setAttribute("aria-describedby", message.id);
    else input.removeAttribute("aria-describedby");
    message.textContent = error;
  }
  return { field, input, validate };
}

export function mountNativeFields(container: HTMLElement, id: string, appearance: "filled-darker" | "filled-lighter") {
  const offset = textField("Offset", id + "-offset");
  offset.input.inputMode = "decimal";
  offset.input.required = true;
  offset.input.value = "0";
  for (const [slot, text] of [["start", "X"], ["end", "Å"]]) {
    const unit = document.createElement("span");
    unit.slot = slot;
    unit.textContent = text;
    offset.input.append(unit);
  }

  const color = textField("Series color", id + "-color");
  color.input.value = "";
  const form = document.createElement("form");
  form.noValidate = true;
  const apply = document.createElement("fluent-button");
  apply.setAttribute("type", "submit");
  apply.textContent = "Apply measurements";
  const values = document.createElement("output");
  values.setAttribute("aria-label", "Applied measurements");
  form.append(offset.field, color.field, apply, values);
  form.onsubmit = event => {
    event.preventDefault();
    const text = offset.input.value.trim();
    const number = Number(text);
    const validOffset = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) && Number.isFinite(number);
    const hex = color.input.value.trim();
    const validColor = !hex || /^#[0-9a-f]{6}$/i.test(hex);
    offset.validate(validOffset ? "" : "Enter a finite decimal value for Offset.");
    color.validate(validColor ? "" : "Enter Series color as #RRGGBB.");
    if (!validOffset || !validColor) {
      (validOffset ? color : offset).input.focus();
      return;
    }
    values.textContent = [number + " Å", hex.toUpperCase()].filter(Boolean).join(" · ");
  };

  const notes = document.createElement("fluent-textarea");
  notes.setAttribute("appearance", appearance);
  notes.setAttribute("placeholder", "Describe the observation");
  const label = document.createElement("span");
  label.slot = "label";
  label.textContent = "Annotation";
  notes.append(label);
  const dropdown = document.createElement("fluent-dropdown") as NativeDropdown;
  // In Fluent WC 3.2.5 an unset open property omits aria-expanded on the combobox.
  // Drop the explicit initial state when Fluent initializes a closed dropdown itself.
  dropdown.open = false;
  const axisField = document.createElement("fluent-field");
  const axisLabel = document.createElement("label");
  axisLabel.slot = "label";
  axisLabel.textContent = "Axis";
  dropdown.slot = "input";
  dropdown.setAttribute("appearance", "transparent");
  const list = document.createElement("fluent-listbox");
  for (const axis of ["X", "Y", "Z"]) {
    const option = document.createElement("fluent-option");
    option.textContent = axis;
    option.setAttribute("value", axis);
    option.toggleAttribute("selected", axis === "X");
    list.append(option);
  }
  dropdown.append(list);
  axisField.append(axisLabel, dropdown);
  container.append(form, notes, axisField);
  return () => container.replaceChildren();
}
