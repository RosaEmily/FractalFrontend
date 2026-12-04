/** Clave de una celda de notas: `alumno:evaluación`. */
export const cellKey = (studentId: number, evaluationId: number) =>
  `${studentId}:${evaluationId}`;
