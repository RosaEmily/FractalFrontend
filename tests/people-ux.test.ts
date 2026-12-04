import { describe, expect, it, vi } from "vitest";
import {
  canReplaceEmail,
  emailPart,
  suggestInstitutionalEmail,
} from "../src/shared/utils/institutional-email";
import { useEmailSuggestion } from "../src/modules/admin/modules/people/shared/form/useEmailSuggestion";
import { useDuplicateCheck } from "../src/modules/admin/modules/people/shared/form/useDuplicateCheck";
import {
  groupPermissions,
  permissionResource,
  toggleGroup,
} from "../src/modules/admin/modules/security/modules/roles/utils/permission-groups";
import { jobOfferSchema } from "../src/modules/admin/modules/jobs/modules/job-offers/schema";
import {
  generatePassword,
  strongPassword,
} from "../src/shared/utils/password-schema";

describe("correo institucional", () => {
  it("quita tildes, espacios y usa la primera palabra", () => {
    expect(emailPart("  José  Luis ")).toBe("jose");
    expect(emailPart("Ñañez")).toBe("nanez");
    expect(
      suggestInstitutionalEmail("María José", "Pérez Núñez", "x.com"),
    ).toBe("maria.perez@x.com");
  });

  it("no sugiere si falta nombre o apellido", () => {
    expect(suggestInstitutionalEmail("Ana", "", "x.com")).toBeNull();
    expect(suggestInstitutionalEmail(null, "Paz", "x.com")).toBeNull();
  });

  it("solo reemplaza un correo vacío o no editado", () => {
    expect(canReplaceEmail("", null)).toBe(true);
    expect(canReplaceEmail("a@b.com", "a@b.com")).toBe(true);
    expect(canReplaceEmail("mio@gmail.com", "a@b.com")).toBe(false);
  });

  it("respeta la edición manual entre sugerencias", () => {
    const { suggest } = useEmailSuggestion();
    const fields = {
      first_name: { value: "Ana" as string | null },
      last_name: { value: "Paz" as string | null },
      email: { value: null as string | null },
    };
    suggest(fields);
    const first = fields.email.value;
    expect(first).toMatch(/^ana\.paz@/);
    fields.last_name.value = "Ríos";
    suggest(fields);
    expect(fields.email.value).toMatch(/^ana\.rios@/);
    fields.email.value = "manual@gmail.com";
    fields.last_name.value = "Soto";
    suggest(fields);
    expect(fields.email.value).toBe("manual@gmail.com");
  });
});

describe("duplicados", () => {
  it("avisa 'Ya existe' y omite el valor original", async () => {
    const { duplicates, check } = useDuplicateCheck();
    const finder = vi.fn().mockResolvedValue("Ana Paz");
    await check("email", "a@b.com", finder);
    expect(duplicates.email).toBe("Ya existe: Ana Paz");
    await check("email", "a@b.com", finder, "a@b.com");
    expect(duplicates.email).toBeNull();
    expect(finder).toHaveBeenCalledTimes(1);
  });

  it("ignora errores y valores vacíos", async () => {
    const { duplicates, check } = useDuplicateCheck();
    await check("email", "a@b.com", () => Promise.reject(new Error("red")));
    expect(duplicates.email).toBeNull();
    const finder = vi.fn();
    await check("email", "  ", finder);
    expect(finder).not.toHaveBeenCalled();
  });
});

describe("permisos agrupados", () => {
  const p = (id: number, name: string) => ({ id, name, description: name });

  it("agrupa por recurso y une los recursos de un solo permiso", () => {
    expect(permissionResource("CLASS_SESSIONS_VIEW")).toBe("CLASS_SESSIONS");
    expect(permissionResource("OFFERS_GENERATE_SESSIONS")).toBe("OFFERS");
    const groups = groupPermissions([
      p(1, "COURSES_VIEW"),
      p(2, "COURSES_CREATE"),
      p(3, "REPORTS_REVENUE_VIEW"),
      p(4, "REPORTS_AGING_VIEW"),
    ]);
    expect(groups.map((g) => [g.key, g.items.length])).toEqual([
      ["COURSES", 2],
      ["REPORTS", 2],
    ]);
  });

  it("selecciona y quita un grupo sin tocar el resto", () => {
    expect(toggleGroup([9], [1, 2], true).sort()).toEqual([1, 2, 9]);
    expect(toggleGroup([1, 2, 9], [1, 2], false)).toEqual([9]);
  });
});

describe("oferta laboral", () => {
  const base = { title: "Analista" };
  it("rechaza fechas de publicación futuras", () => {
    expect(
      jobOfferSchema.safeParse({ ...base, posted_at: "2999-01-01" }).success,
    ).toBe(false);
    expect(
      jobOfferSchema.safeParse({ ...base, posted_at: "2020-01-01" }).success,
    ).toBe(true);
    expect(jobOfferSchema.safeParse({ ...base, posted_at: null }).success).toBe(
      true,
    );
  });
});

describe("contraseña generada", () => {
  it("cumple el esquema del campo", () => {
    for (let i = 0; i < 50; i++) {
      expect(strongPassword().safeParse(generatePassword()).success).toBe(true);
    }
  });
});
