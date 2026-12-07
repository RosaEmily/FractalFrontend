/** Errores 422 de la API por campo (`courses.0.start_date` → mensajes). */
export type ServerErrors = Record<string, string[]>;

/** `details` de un error de la API, o vacío si no trae errores por campo. */
export const serverErrorsOf = (error: unknown): ServerErrors => {
  const details = (error as { details?: unknown } | null)?.details;
  return details && typeof details === "object" && !Array.isArray(details)
    ? (details as ServerErrors)
    : {};
};

const courseEntries = (errors: ServerErrors) =>
  Object.entries(errors).filter(([key]) => key.startsWith("courses."));

/** Mensajes de los cursos y horarios, para el resumen. */
export const courseProblemsOf = (errors: ServerErrors): string[] =>
  courseEntries(errors).flatMap(([, messages]) => messages);

/** Primer error del inicio de un curso: se muestra bajo "Inicio de clases". */
export const classStartProblemOf = (errors: ServerErrors): string | null =>
  courseEntries(errors).find(([key]) => key.endsWith(".start_date"))?.[1][0] ??
  null;
