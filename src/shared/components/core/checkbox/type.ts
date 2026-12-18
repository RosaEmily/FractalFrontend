import type { CheckboxProps } from "primevue/checkbox";

export interface CheckboxCoreProps {
  modelValue?: boolean;
  inputId?: CheckboxProps["inputId"];
  ariaLabel?: CheckboxProps["ariaLabel"];
  ariaLabelledby?: CheckboxProps["ariaLabelledby"];
  invalid?: CheckboxProps["invalid"];
  disabled?: CheckboxProps["disabled"];
  readonly?: CheckboxProps["readonly"];
  dt?: CheckboxProps["dt"];
  pt?: CheckboxProps["pt"];
  ptOptions?: CheckboxProps["ptOptions"];
  unstyled?: CheckboxProps["unstyled"];
}

export interface CheckboxCoreEmits {
  (e: "update:model-value", value: boolean): void;
}
