import { describe, expect, it } from "vitest";
import { withSubjectTypeFilter } from "@/modules/admin/utils/subject-type-filter";

describe("withSubjectTypeFilter (Tipo de testimonio)", () => {
  it("curso = sin línea de carrera", () => {
    const out = withSubjectTypeFilter({
      filters: { subject_type: { value: "course", matchMode: "equals" }, rating: { value: 5 } },
    }) as { filters: Record<string, { value: unknown; matchMode: string }> };

    expect(out.filters.subject_type).toBeUndefined();
    expect(out.filters.enrollment_item_id).toMatchObject({ value: null, matchMode: "equals" });
    expect(out.filters.rating.value).toBe(5);
  });

  it("línea de carrera = con línea de carrera", () => {
    const out = withSubjectTypeFilter({
      filters: { subject_type: { value: "learning_path", matchMode: "equals" } },
    }) as { filters: Record<string, { value: unknown; matchMode: string }> };

    expect(out.filters.enrollment_item_id).toMatchObject({ value: null, matchMode: "notEquals" });
  });

  it("sin filtro de tipo no toca los parámetros", () => {
    const params = { filters: { rating: { value: 3 } } };
    expect(withSubjectTypeFilter(params)).toBe(params);
  });
});
