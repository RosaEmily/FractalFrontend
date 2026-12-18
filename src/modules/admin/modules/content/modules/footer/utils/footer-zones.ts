export type ViewId = "footer" | "contact" | "form";
export interface Zone {
  id: string;
  label: string;
  view: ViewId;
  /** Campos del formulario que edita, para marcar errores. */
  fields: string[];
}

export const VIEWS: { id: ViewId; label: string }[] = [
  { id: "footer", label: "Pie de página" },
  { id: "contact", label: "Página de Contacto" },
  { id: "form", label: "Formulario de contacto" },
];

export const ZONES: Zone[] = [
  { id: "brand", label: "Marca", view: "footer", fields: ["brand_text"] },
  { id: "columns", label: "Columnas de enlaces", view: "footer", fields: [] },
  { id: "contact", label: "Contacto", view: "footer", fields: [] },
  { id: "social", label: "Redes", view: "footer", fields: [] },
  {
    id: "legal",
    label: "Datos legales",
    view: "footer",
    fields: ["legal_name", "location_text", "ruc", "legal_address"],
  },
  {
    id: "intro",
    label: "Encabezado",
    view: "contact",
    fields: ["cp_eyebrow", "cp_title", "cp_title_accent", "cp_description"],
  },
  {
    id: "note-mail",
    label: "Nota del correo",
    view: "contact",
    fields: ["cp_email_note"],
  },
  {
    id: "note-phone",
    label: "Nota del teléfono",
    view: "contact",
    fields: ["cp_phone_note"],
  },
  {
    id: "note-pin",
    label: "Nota de la dirección",
    view: "contact",
    fields: ["cp_address_note"],
  },
  {
    id: "note-whatsapp",
    label: "Nota del WhatsApp",
    view: "contact",
    fields: ["cp_whatsapp_note"],
  },
  {
    id: "note",
    label: "Nota del formulario",
    view: "form",
    fields: ["cp_form_note"],
  },
];
