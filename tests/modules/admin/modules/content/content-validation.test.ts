import { describe, expect, it } from "vitest";

import { contactSchema } from "@/modules/admin/modules/content/modules/contacts/utils/contact-schema";
import { isValidRuc } from "@/modules/admin/modules/content/modules/footer/utils/footer-form";
import { STRING_REGEX } from "@/shared/constants/zod";

const contact = (type: string, value: string) =>
  contactSchema.safeParse({ description: "Canal de prueba", type, value, isFavorite: false });

describe("contactos: el valor debe respetar el tipo", () => {
  it.each([
    ["email", "contacto@empresa.com", true],
    ["email", "a..b@x.com", false],
    ["email", "mal@x", false],
    ["mobile", "987 654 321", true],
    ["mobile", "+51987654321", true],
    ["mobile", "887654321", false],
    ["mobile", "98765", false],
    ["phone", "01 234 5678", true],
    ["phone", "054-123456", true],
    ["phone", "987654321", false],
    ["phone", "12345", false],
    ["address", "Av. Ejemplo 123, Lima", true],
    ["address", "xx 1", false],
    ["address", "aaaaaaaaaaaa", false],
    ["other", "---", false],
  ])("%s %s -> %s", (type, value, ok) => {
    const r = contact(type, value);
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(ok);
  });
});

describe("RUC y enlaces", () => {
  it("valida el dígito verificador del RUC", () => {
    expect(isValidRuc("20100070970")).toBe(true);
    expect(isValidRuc("20100070971")).toBe(false);
    expect(isValidRuc("30100070970")).toBe(false);
  });

  it("solo acepta enlaces https con dominio", () => {
    expect(STRING_REGEX.urlHttps.test("https://facebook.com/fractal")).toBe(true);
    expect(STRING_REGEX.urlHttps.test("http://facebook.com")).toBe(false);
    expect(STRING_REGEX.urlHttps.test("https://localhost")).toBe(false);
    expect(STRING_REGEX.urlHttps.test("facebook.com")).toBe(false);
  });
});

describe("direcciones", () => {
  it("exige una dirección con sentido", async () => {
    const { isFullAddress } = await import("@/shared/utils/address");
    expect(isFullAddress("Av. Arequipa 1234, Lince")).toBe(true);
    expect(isFullAddress("aaaaaaaaaaaa")).toBe(false);
    expect(isFullAddress("Av 1")).toBe(false);
  });
});
