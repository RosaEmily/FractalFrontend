import type { InputTextProps } from "primevue/inputtext";

export interface InputTextCoreProps {
  label?: string;
  /** id del input; si no viene se genera uno. */
  id?: string;
  defaultValue?: InputTextProps["defaultValue"];
  name?: InputTextProps["name"];
  placeholder?: InputTextProps["placeholder"];
  size?: InputTextProps["size"];
  invalid?: InputTextProps["invalid"];
  disabled?: InputTextProps["disabled"];
  variant?: InputTextProps["variant"];
  fluid?: InputTextProps["fluid"];
  formControl?: InputTextProps["formControl"];
  dt?: InputTextProps["dt"];
  pt?: InputTextProps["pt"];
  ptOptions?: InputTextProps["ptOptions"];
  unstyled?: InputTextProps["unstyled"];
  /** Sugerencia al navegador (p. ej. `one-time-code`, `email`); llega al `<input>`. */
  autocomplete?: string;
  /** Teclado móvil (`numeric` para códigos). */
  inputmode?: "text" | "numeric" | "decimal" | "tel" | "email" | "search" | "url" | "none";
  autofocus?: boolean;
  /** Tope duro de caracteres: el navegador impide teclear de más. */
  maxlength?: number;
  messageError?: string | null;
  /** Marca visual de campo obligatorio en el label. */
  required?: boolean;
  /** Aclaración corta junto al label (el diseño la llama hint). */
  hintLabel?: string | null;
  messagesInfo?: string | string[] | null;
}
