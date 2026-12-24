import { describe, expect, it } from "vitest";
import { parseDelimited, toCsv } from "@/shared/utils/csv";

describe("toCsv", () => {
  it("entrecomilla una celda con retorno de carro para que no parta la fila", () => {
    const csv = toCsv([["uno\rdos", "tres"]]);

    expect(csv).toBe('"uno\rdos",tres');
    expect(parseDelimited(csv)).toEqual([["uno\ndos", "tres"]]);
  });
});
