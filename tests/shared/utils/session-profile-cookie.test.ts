import { afterEach, describe, expect, it } from "vitest";
import {
  clearSession,
  getSessionUserRaw,
  setSessionUser,
  stripSensitiveProfile,
} from "@/shared/utils/session";

const PROFILE = {
  id: 7,
  first_name: "Ana",
  email: "ana@example.com",
  roles: ["STUDENT"],
  document_number: "12345678",
  phone: "987654321",
  address: "Av. Prueba 123",
  birth_date: "2000-01-01",
  profile: { kind: "student", phone: "987654321", address: "Av. Prueba 123", birth_date: "2000-01-01" },
};

describe("cookie de perfil", () => {
  afterEach(() => clearSession("classroom"));

  it("quita documento, teléfono, domicilio y nacimiento y conserva lo que pinta el layout", () => {
    const safe = stripSensitiveProfile(PROFILE);

    expect(safe).toEqual({
      id: 7,
      first_name: "Ana",
      email: "ana@example.com",
      roles: ["STUDENT"],
    });
  });

  it("no escribe datos personales sensibles en la cookie, con o sin permisos", () => {
    setSessionUser("classroom", JSON.stringify({ ...PROFILE, permissions: [] }), new Date(Date.now() + 3_600_000));

    const raw = String(getSessionUserRaw("classroom"));

    expect(raw).not.toContain("12345678");
    expect(raw).not.toContain("987654321");
    expect(raw).not.toContain("Av. Prueba");
    expect(raw).not.toContain("2000-01-01");
    expect(raw).toContain("Ana");
  });

  it("también limpia cuando el perfil no trae permisos", () => {
    setSessionUser("classroom", JSON.stringify(PROFILE), new Date(Date.now() + 3_600_000));

    expect(String(getSessionUserRaw("classroom"))).not.toContain("987654321");
    expect(String(getSessionUserRaw("classroom"))).not.toContain("12345678");
  });
});
