import { describe, expect, it } from "vitest";
import { instructorsQuery } from "@/modules/landing/composables/v7/useInstructorsDirectory";

describe("instructorsQuery", () => {
  it("lee búsqueda, especialidad y página de la URL", () => {
    expect(instructorsQuery({ search: " paula ", specialty: "BIM", page: "3" }))
      .toEqual({ search: "paula", specialty: "BIM", page: 3 });
  });

  it("ignora valores repetidos o inválidos", () => {
    for (const page of ["0", "-2", "1.5", "abc"]) expect(instructorsQuery({ page }).page).toBe(1);
    expect(instructorsQuery({ search: ["a", "b"] }).search).toBe("");
    expect(instructorsQuery({ search: "x".repeat(150) }).search).toHaveLength(100);
  });
});
