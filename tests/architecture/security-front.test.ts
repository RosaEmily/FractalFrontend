import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { FilterMatchMode } from "@primevue/core";
import { persistableFilters } from "@/shared/components/ui/grid/utils/format";

describe("persistableFilters", () => {
  it("no guarda filtros de texto libre pero sí listas, selección y operadores", () => {
    const result = persistableFilters({
      dni: { value: "12345678", matchMode: FilterMatchMode.CONTAINS },
      status: { value: "active", matchMode: FilterMatchMode.EQUALS },
      courses: { value: [1, 2], matchMode: FilterMatchMode.IN },
      name: {
        operator: "and",
        constraints: [{ value: "ana", matchMode: FilterMatchMode.STARTS_WITH }],
      },
    });
    expect(result.dni).toBeUndefined();
    expect(result.status).toEqual({ value: "active", matchMode: "equals" });
    expect(result.courses).toEqual({ value: [1, 2], matchMode: "in" });
    expect(
      (result.name as { constraints: { value: unknown }[] }).constraints[0].value,
    ).toBeNull();
  });

  it("tolera filtros indefinidos", () => {
    expect(persistableFilters(undefined)).toEqual({});
  });
});

describe("enlaces target=_blank", () => {
  it("todos llevan rel con noopener y noreferrer", () => {
    const files = execSync(
      "grep -rl 'target=\"_blank\"' src --include=*.vue --include=*.ts || true",
      { encoding: "utf8" },
    )
      .split("\n")
      .filter(Boolean);
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gs)) {
        expect(m[0], file).toMatch(/rel="noopener noreferrer"/);
      }
    }
  });
});
