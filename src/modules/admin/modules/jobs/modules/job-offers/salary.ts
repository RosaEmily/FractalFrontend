/*
 * La API guarda el salario como texto. El formulario lo arma desde montos y
 * periodo, y vuelve a separarlo al editar.
 */
export const SALARY_PERIODS = ["mensual", "quincenal", "semanal", "por hora"] as const;
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

export interface Salary {
  min: number | null;
  max: number | null;
  period: SalaryPeriod;
}

const AMOUNT = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)`;
const PATTERN = new RegExp(
  String.raw`^S/\.?\s*${AMOUNT}(?:\s*[-–a]\s*(?:S/\.?\s*)?${AMOUNT})?(?:\s+(${SALARY_PERIODS.join("|")}))?$`,
  "i",
);

const toNumber = (text?: string) => (text ? Number(text.replace(/,/g, "")) : null);
const toText = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** `null` si el texto guardado no tiene este formato (p. ej. «A convenir»). */
export const parseSalary = (value: string | null | undefined): Salary | null => {
  const match = PATTERN.exec(value?.trim() ?? "");
  if (!match) return null;
  return {
    min: toNumber(match[1]),
    max: toNumber(match[2]),
    period: (match[3]?.toLowerCase() as SalaryPeriod | undefined) ?? "mensual",
  };
};

export const formatSalary = ({ min, max, period }: Salary): string | null => {
  const amounts = [min, max].filter((amount): amount is number => amount !== null);
  return amounts.length ? `S/ ${amounts.map(toText).join(" - ")} ${period}` : null;
};
