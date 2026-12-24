import { describe, expect, it } from "vitest";
import { zoneFromPath } from "@/shared/utils/session";

describe("zona según la ruta", () => {
  it.each(["/AULA", "/Aula/cursos", "/AULA/login", "/CheckOut/pago"])(
    "%s es del aula aunque cambien las mayúsculas",
    (path) => expect(zoneFromPath(path)).toBe("classroom"),
  );

  it.each(["/admin", "/ADMIN/users", "/aulas"])(
    "%s sigue siendo del panel",
    (path) => expect(zoneFromPath(path)).toBe("admin"),
  );
});
