import { describe, expect, it } from "vitest";
import { parseDelimited, toCsv } from "@/shared/utils/csv";

describe("toCsv", () => {
  it("entrecomilla una celda con retorno de carro para que no parta la fila", () => {
    const csv = toCsv([["uno\rdos", "tres"]]);

    expect(csv).toBe('"uno\rdos";tres');
    expect(parseDelimited(csv)).toEqual([["uno\ndos", "tres"]]);
  });

  it("separa con punto y coma, como la exportación de la API", () => {
    expect(toCsv([["a", "b,c", "d"]])).toBe('a;"b,c";d');
  });

  it.each([";", ",", "\t", "\r", "\n"])(
    "neutraliza una fórmula tras el separador interno %j",
    (separator) => {
      for (const start of ["=", "+", "-", "@"]) {
        const [row] = parseDelimited(
          toCsv([[`a${separator}${start}HYPERLINK(1)`, "b"]]),
        );
        expect(row?.[0]).toContain(`'${start}HYPERLINK(1)`);
      }
    },
  );

  it.each([",", ";", "\t"])(
    "neutraliza una fórmula precedida de comillas o espacios tras %j",
    (separator) => {
      for (const prefix of ['"', " ", ' "']) {
        const [row] = parseDelimited(
          toCsv([[`a${separator}${prefix}=1+1`, "b"]]),
        );
        expect(row?.[0]).toBe(`a${separator}'${prefix}=1+1`);
      }
    },
  );

  it.each([" ", "\u00a0", "\ufeff"])(
    "neutraliza una fórmula al inicio aunque la preceda %j",
    (prefix) => {
      expect(toCsv([[`${prefix}=1+1`]])).toBe(`'${prefix}=1+1`);
    },
  );

  it("neutraliza una celda que empieza con salto de línea", () => {
    expect(toCsv([["\n=1"]])).toBe("\"'\n'=1\"");
  });

  it("se vuelve a leer igual con una cabecera de varias líneas", () => {
    const grid = [
      ["uno\ndos", "tres"],
      ["a", "b"],
    ];

    expect(parseDelimited(toCsv(grid))).toEqual(grid);
  });
});
