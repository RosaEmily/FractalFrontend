import { describe, expect, it } from "vitest";
import { FilterMatchMode } from "@primevue/core";
import { primeToApiFilters } from "@/shared/components/ui/grid/utils/format";

describe("primeToApiFilters", () => {
  it("descarta filtros vacíos: null, texto vacío y lista vacía", () => {
    const result = primeToApiFilters({
      a: { value: null, matchMode: FilterMatchMode.EQUALS },
      b: { value: "", matchMode: FilterMatchMode.CONTAINS },
      c: { value: [], matchMode: FilterMatchMode.IN },
    });
    expect(result).toEqual({});
  });

  it("conserva una lista con valores y usa filterKey como clave", () => {
    const result = primeToApiFilters(
      { courseNames: { value: [2, 6], matchMode: FilterMatchMode.IN } },
      { courseNames: "items.offer.offerCourses.course_id" },
    );
    expect(result).toEqual({
      "items.offer.offerCourses.course_id": { value: [2, 6], matchMode: "in" },
    });
  });
});

describe("primeToApiFilters con lista y modo de texto", () => {
  it("convierte contains + lista en IN para que la API no falle", () => {
    const result = primeToApiFilters({
      c: { value: [1], matchMode: FilterMatchMode.CONTAINS },
    });
    expect(result.c).toEqual({ value: [1], matchMode: "in" });
  });
});
