import { INSTITUTIONAL_EMAIL_DOMAIN } from "@/shared/constants/institutional-email";

/** Primera palabra en minúsculas, sin tildes ni símbolos: "José Ñañez" → "jose". */
export const emailPart = (text: string | null | undefined): string => {
  const first = (text ?? "").trim().split(/\s+/)[0] ?? "";
  return first
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

/** `nombre.apellido@dominio`, o `null` si falta alguna de las dos partes. */
export const suggestInstitutionalEmail = (
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  domain: string = INSTITUTIONAL_EMAIL_DOMAIN,
): string | null => {
  const first = emailPart(firstName);
  const last = emailPart(lastName);
  return first && last ? `${first}.${last}@${domain}` : null;
};

/** Solo se sobrescribe un correo vacío o que aún es la última sugerencia (no editado a mano). */
export const canReplaceEmail = (
  current: string | null | undefined,
  lastSuggested: string | null,
): boolean => !current?.trim() || current === lastSuggested;
