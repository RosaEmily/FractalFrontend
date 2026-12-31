/** Primera, última y vecinas de la actual; `null` marca un salto ("…"). */
export function pageNumbers(page: number, totalPages: number): (number | null)[] {
  const shown = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
  return shown.flatMap((n, i) => (i && n - (shown[i - 1] as number) > 1 ? [null, n] : [n]));
}
