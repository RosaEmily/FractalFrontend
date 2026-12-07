/** Escala vigesimal por defecto (`course_evaluations.max_score`). */
export const DEFAULT_MAX_SCORE = 20;

export interface EvaluationRow {
  id: number | null;
  name: string;
  evaluation_type_id: number | null;
  weight: number | null;
  /** Con notas puestas la API la protege: no se puede borrar ni cambiar peso. */
  graded_count: number;
}
