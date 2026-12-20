/**
 * Captura rápida con teclado: Enter baja a la misma evaluación del alumno
 * siguiente (como en una hoja de cálculo); en la última fila sube a la primera
 * celda libre de la columna siguiente. Se engancha UNA vez en el contenedor de
 * la grilla; cada celda marca su columna con `data-grade-col`.
 */
export const onGradeEnter = (event: KeyboardEvent) => {
  if (event.key !== "Enter") return;

  const input = event.target as HTMLElement | null;
  const cell = input?.closest<HTMLElement>("[data-grade-col]");
  const grid = input?.closest<HTMLElement>("[data-grade-grid]");
  if (!input || !cell || !grid) return;

  event.preventDefault();

  const cells = [
    ...grid.querySelectorAll<HTMLInputElement>(
      "[data-grade-col] input:not(:disabled)",
    ),
  ];
  const column = cell.dataset.gradeCol;
  const sameColumn = cells.filter(
    (el) =>
      el.closest<HTMLElement>("[data-grade-col]")?.dataset.gradeCol === column,
  );
  const next =
    sameColumn[sameColumn.indexOf(input as HTMLInputElement) + 1] ??
    cells[cells.indexOf(input as HTMLInputElement) + 1];

  next?.focus();
  next?.select();
};
