import { describe, expect, it } from "vitest";
import { buildBreadcrumb } from "@/modules/admin/utils/breadcrumb";

const lists = ["certificates.list", "evaluations.list"];
const build = (title: string, name: string) => buildBreadcrumb(title, name, (n) => lists.includes(n));

describe("migas del panel", () => {
  it("enlaza el listado desde una pantalla interior", () => {
    expect(build("Certificación | Certificados | Actualizar", "certificates.update")).toEqual([
      { label: "Inicio", to: "admin-home" },
      { label: "Certificación" },
      { label: "Certificados", to: "certificates.list" },
      { label: "Actualizar" },
    ]);
  });

  it("en el listado omite «Lista»", () => {
    expect(build("Certificación | Certificados | Lista", "certificates.list").map((c) => c.label)).toEqual([
      "Inicio",
      "Certificación",
      "Certificados",
    ]);
  });

  it("funciona sin grupo y no aparece en el inicio", () => {
    expect(build("Evaluaciones | Crear", "evaluations.create")[1]).toEqual({
      label: "Evaluaciones",
      to: "evaluations.list",
    });
    expect(build("Home", "admin-home")).toEqual([]);
  });
});
