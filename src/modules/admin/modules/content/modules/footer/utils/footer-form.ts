import { z } from "zod";

import type { FooterBodyDTO, FooterColumnDTO } from "../dto/footer.dto";

export const emptyForm = (): FooterBodyDTO => ({
  brand_text: null,
  legal_name: null,
  location_text: null,
  ruc: null,
  legal_address: null,
  cp_eyebrow: null,
  cp_title: null,
  cp_title_accent: null,
  cp_description: null,
  cp_email_note: null,
  cp_phone_note: null,
  cp_address_note: null,
  cp_whatsapp_note: null,
  cp_form_note: null,
});

const optionalText = (max: number, label: string) =>
  z
    .string()
    .max(max, { message: `${label} no puede tener más de ${max} caracteres` })
    .nullable()
    .optional();

export const formSchema = z.object({
  brand_text: optionalText(500, "La descripción"),
  legal_name: optionalText(150, "La razón social"),
  location_text: optionalText(100, "El texto de ubicación"),
  ruc: z
    .string()
    .regex(/^\d{11}$/, { message: "El RUC debe tener 11 dígitos" })
    .nullable()
    .optional()
    .or(z.literal("")),
  legal_address: optionalText(255, "La dirección legal"),
  cp_eyebrow: optionalText(80, "El texto"),
  cp_title: optionalText(80, "El título"),
  cp_title_accent: optionalText(80, "El título resaltado"),
  cp_description: optionalText(300, "La descripción"),
  cp_email_note: optionalText(80, "La nota"),
  cp_phone_note: optionalText(80, "La nota"),
  cp_address_note: optionalText(80, "La nota"),
  cp_whatsapp_note: optionalText(80, "La nota"),
  cp_form_note: optionalText(120, "La nota"),
});

/** Devuelve los errores de las columnas, por posición; vacío si todo está bien. */
export const validateColumns = (list: FooterColumnDTO[]): Record<string, string> => {
  const found: Record<string, string> = {};
  list.forEach((column, ci) => {
    if (!column.title?.trim()) found[`${ci}`] = "Escribe el título de la columna";
    column.links.forEach((link, li) => {
      if (!link.label?.trim()) found[`${ci}-${li}`] = "Escribe el texto del enlace";
      else if (link.type === "page" && !link.page)
        found[`${ci}-${li}`] = "Elige la página a la que lleva";
      else if (link.type === "url" && !/^https?:\/\/\S+$/i.test(link.url ?? ""))
        found[`${ci}-${li}`] = "Escribe una dirección válida que empiece con https://";
    });
  });
  return found;
};
