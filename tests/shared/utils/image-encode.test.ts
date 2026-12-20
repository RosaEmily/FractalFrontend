import { describe, expect, it } from "vitest";
import { encodeWithin, renameForMime, type BlobEncoder } from "@/shared/utils/image-encode";

const blob = (type: string, kb: number) => new Blob([new Uint8Array(kb * 1024)], { type });

describe("encodeWithin", () => {
  it("devuelve el formato original si ya cabe", async () => {
    const encode: BlobEncoder = async (mime) => blob(mime, 100);
    const out = await encodeWithin(encode, { mime: "image/jpeg", maxKb: 200, allowed: ["image/jpeg"] });
    expect(out?.type).toBe("image/jpeg");
  });

  it("baja la calidad hasta que cabe", async () => {
    const tried: Array<number | undefined> = [];
    const encode: BlobEncoder = async (mime, quality) => {
      tried.push(quality);
      return blob(mime, Math.round((quality ?? 1) * 400));
    };
    const out = await encodeWithin(encode, { mime: "image/jpeg", maxKb: 250, allowed: ["image/jpeg"] });
    expect(out).not.toBeNull();
    expect(out!.size).toBeLessThanOrEqual(250 * 1024);
    expect(tried.length).toBeGreaterThan(1);
  });

  it("un PNG que no cabe pasa a otro formato aceptado", async () => {
    const encode: BlobEncoder = async (mime) => blob(mime, mime === "image/png" ? 900 : 80);
    const out = await encodeWithin(encode, {
      mime: "image/png",
      maxKb: 200,
      allowed: ["image/png", "image/webp"],
    });
    expect(out?.type).toBe("image/webp");
  });

  it("no usa formatos que el campo no acepta", async () => {
    const encode: BlobEncoder = async (mime) => blob(mime, mime === "image/png" ? 900 : 80);
    const out = await encodeWithin(encode, { mime: "image/png", maxKb: 200, allowed: ["image/png"] });
    expect(out).toBeNull();
  });

  it("descarta el resultado cuando el navegador no soporta el formato pedido", async () => {
    const encode: BlobEncoder = async () => blob("image/png", 50);
    const out = await encodeWithin(encode, { mime: "image/webp", maxKb: 200, allowed: ["image/webp"] });
    expect(out).toBeNull();
  });

  it("devuelve null si nada cabe", async () => {
    const encode: BlobEncoder = async (mime) => blob(mime, 900);
    expect(
      await encodeWithin(encode, { mime: "image/jpeg", maxKb: 100, allowed: ["image/jpeg"] }),
    ).toBeNull();
  });
});

describe("renameForMime", () => {
  it("cambia la extensión al formato final", () => {
    expect(renameForMime("foto.PNG", "image/webp")).toBe("foto.webp");
    expect(renameForMime("sin-extension", "image/jpeg")).toBe("sin-extension.jpg");
  });
});
