export const SUBJECT_COURSE = "course";
export const SUBJECT_PATH = "learning_path";

interface FilterParams {
  filters?: Record<string, { value: unknown; matchMode?: string }>;
}

/**
 * "Tipo" no es una columna: un testimonio o certificado es de un curso (`enrollment_course_id`)
 * o de una línea (`enrollment_item_id`, que solo tiene el segundo). Se traduce
 * el centinela a "línea de carrera es / no es nula". Lo usan el listado y la
 * exportación, para que ambos respeten el mismo filtro.
 */
export const withSubjectTypeFilter = (
  params: unknown,
): Record<string, unknown> => {
  const p = (params ?? {}) as FilterParams;
  const { subject_type: type, ...rest } = p?.filters ?? {};
  if (!type?.value) return p as Record<string, unknown>;

  return {
    ...p,
    filters: {
      ...rest,
      enrollment_item_id: {
        ...type,
        value: null,
        matchMode: type.value === SUBJECT_PATH ? "notEquals" : "equals",
      },
    },
  };
};
