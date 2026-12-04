import { describe, expect, it } from "vitest";

import {
  detectPlatform,
  nextOrder,
  normalizeUrl,
  slugify,
} from "@/modules/admin/modules/content/utils/content-ux";
import { SOCIAL_NETWORK_SCHEMA } from "@/modules/admin/modules/content/modules/social-networks/constants/social-network.schema";

describe("slugify", () => {
  it.each([
    ["Política de Privacidad", "politica-de-privacidad"],
    ["  ¿Términos y condiciones?  ", "terminos-y-condiciones"],
    ["Año 2025 — Niños", "ano-2025-ninos"],
    ["", ""],
    [null, ""],
  ])("%s -> %s", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("recorta al máximo sin dejar guion final", () => {
    expect(slugify("aaa bbb", 4)).toBe("aaa");
  });
});

describe("normalizeUrl", () => {
  it("agrega https:// si falta", () => {
    expect(normalizeUrl("facebook.com/fractal")).toBe(
      "https://facebook.com/fractal",
    );
    expect(normalizeUrl("  //x.com/a ")).toBe("https://x.com/a");
  });
  it("respeta el esquema existente y los valores vacíos", () => {
    expect(normalizeUrl("http://a.com")).toBe("http://a.com");
    expect(normalizeUrl("")).toBe("");
    expect(normalizeUrl(null)).toBeNull();
  });
});

describe("detectPlatform", () => {
  it.each([
    ["https://www.instagram.com/fractal", "instagram"],
    ["facebook.com/fractal", "facebook"],
    ["https://pe.linkedin.com/company/x", "linkedin"],
    ["https://www.tiktok.com/@x", "tiktok"],
    ["https://youtu.be/abc", "youtube"],
    ["https://twitter.com/x", "x"],
    ["https://wa.me/51987654321", "whatsapp"],
    ["https://notfacebook.com", null],
    ["https://miweb.pe", null],
    ["", null],
  ])("%s -> %s", (url, expected) => {
    expect(detectPlatform(url)).toBe(expected);
  });
});

describe("nextOrder", () => {
  it("devuelve el mayor + 1", () => {
    expect(nextOrder([1, 5, null, 3])).toBe(6);
    expect(nextOrder([])).toBe(1);
  });
});

describe("esquema de red social", () => {
  const parse = (url: string | null) =>
    SOCIAL_NETWORK_SCHEMA.safeParse({ name: "x", url });
  it("completa https:// y mantiene la regla estricta", () => {
    const ok = parse("facebook.com/fractal");
    expect(ok.success && ok.data.url).toBe("https://facebook.com/fractal");
    expect(parse("http://facebook.com/fractal").success).toBe(false);
    expect(parse("hola").success).toBe(false);
    expect(parse(null).success).toBe(false);
  });
});
