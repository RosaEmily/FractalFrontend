import { describe, expect, it } from "vitest";
import { formatValue } from "../src/shared/components/ui/grid/utils/format";
import type { GridUiColumnProps } from "../src/shared/components/ui/grid/column/type";

const col = { field: "issued_date", type: "date", date: { format: "DD/MM/YYYY" } } as GridUiColumnProps<Record<string, unknown>>;

describe("columna de fecha del grid", () => {
  it("una fecha sin hora (medianoche UTC de Laravel) no retrocede un día", () => {
    expect(formatValue(col, { issued_date: "2026-12-04T00:00:00.000000Z" })).toBe("04/12/2026");
    expect(formatValue(col, { issued_date: "2026-12-04T00:00:00Z" })).toBe("04/12/2026");
  });

  it("una fecha con hora sigue convirtiéndose a la zona local", () => {
    const value = "2026-12-04T15:53:33.000000Z";
    const expected = new Date(value);
    const pad = (n: number) => String(n).padStart(2, "0");

    expect(formatValue(col, { issued_date: value })).toBe(
      `${pad(expected.getDate())}/${pad(expected.getMonth() + 1)}/${expected.getFullYear()}`,
    );
  });
});
