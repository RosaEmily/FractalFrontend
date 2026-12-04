import {
  canReplaceEmail,
  suggestInstitutionalEmail,
} from "@/shared/utils/institutional-email";

interface ValueRef {
  value: string | null | undefined;
}

/**
 * Sugiere `nombre.apellido@dominio` al terminar de escribir nombres y
 * apellidos. Si la persona edita el correo, deja de pisarlo.
 */
export function useEmailSuggestion() {
  let lastSuggested: string | null = null;

  const suggest = (fields: {
    first_name: ValueRef;
    last_name: ValueRef;
    email: ValueRef;
  }) => {
    const suggestion = suggestInstitutionalEmail(
      fields.first_name.value,
      fields.last_name.value,
    );
    if (!suggestion || !canReplaceEmail(fields.email.value, lastSuggested))
      return;
    fields.email.value = suggestion;
    lastSuggested = suggestion;
  };

  return { suggest };
}
