import { describe, expect, it } from "vitest";
import { honorColors, splitInfoBands } from "@/modules/landing/utils/info-bands";

describe("splitInfoBands", () => {
  it("separa la entrada y una banda por encabezado; la última va en tinta", () => {
    const { bands, numbered, dense } = splitInfoBands("<p>Entrada</p><h2>A</h2><p>a</p><h2>B</h2><p>b</p>");
    expect(bands.map((b) => [b.title, b.tone, b.intro, b.end])).toEqual([
      ["", "paper", true, false],
      ["A", "cream", false, false],
      ["B", "ink", false, true],
    ]);
    expect(bands[1]!.html).toBe('<h2 class="nf-title">A</h2><p>a</p>');
    expect(numbered).toBe(true);
    expect(dense).toBe(false);
  });

  it("acepta Markdown antiguo y omite el encabezado que repite el título", () => {
    const { bands } = splitInfoBands("# Becas\n\n## Requisitos\n\n1. uno\n2. dos\n\n## Plazo\n\nHoy", "becas");
    expect(bands.map((b) => [b.title, b.tone])).toEqual([["Requisitos", "brick"], ["Plazo", "ink"]]);
    expect(bands[0]!.html).toContain('<ol class="nf-row">');
  });

  it("sin contenido no hay bandas; sin encabezados hay una", () => {
    expect(splitInfoBands("").bands).toEqual([]);
    expect(splitInfoBands("<p></p>").bands).toEqual([]);
    expect(splitInfoBands("<p>solo</p>").bands).toHaveLength(1);
  });

  it("no numera si los títulos ya traen número, y envuelve las tablas", () => {
    const { bands, numbered } = splitInfoBands("<h2>1. A</h2><table><tbody><tr><td>x</td></tr></tbody></table><h2>2. B</h2>");
    expect(numbered).toBe(false);
    expect(bands[0]!.html).toContain('<div class="nf-table" tabindex="0"><table>');
  });

  it("sanea el contenido", () => {
    const html = splitInfoBands('<p onclick="x()">a</p><script>y()</script>').bands[0]!.html;
    expect(html).toBe("<p>a</p>");
  });
});

describe("honorColors", () => {
  const paint = (background: string, html: string) => {
    const root = document.createElement("div");
    root.style.backgroundColor = background;
    root.innerHTML = html;
    document.body.replaceChildren(root);
    honorColors(root);
    return root.querySelector("span")!;
  };

  it("quita solo el color que no se lee sobre su fondo", () => {
    expect(paint("#1f1a14", '<span style="color:#1c1917">a</span>').style.color).toBe("");
    expect(paint("#1f1a14", '<span style="color:#ffffff">a</span>').style.color).not.toBe("");
    expect(paint("#ffffff", '<span style="color:#2563eb">a</span>').style.color).not.toBe("");
    expect(paint("#ffffff", '<span style="color:#ffffff">a</span>').style.color).toBe("");
  });

  it("da texto legible al resaltado sin color", () => {
    expect(paint("#1f1a14", '<span style="background-color:#fff3a0">a</span>').style.color).toBe("rgb(31, 26, 20)");
  });
});
