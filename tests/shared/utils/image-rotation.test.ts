import { describe, expect, it } from "vitest";
import { addRotation, toSourceRect, type Rotation } from "@/shared/utils/image-source";

/** Posición de un píxel del original (W×H) tras girarlo `r` grados en sentido horario. */
const forward = (x: number, y: number, r: Rotation, w: number, h: number) => {
  switch (r) {
    case 90:
      return { x: h - 1 - y, y: x };
    case 180:
      return { x: w - 1 - x, y: h - 1 - y };
    case 270:
      return { x: y, y: w - 1 - x };
    default:
      return { x, y };
  }
};

describe("toSourceRect", () => {
  const W = 40;
  const H = 30;
  const original = { sx: 5, sy: 7, sw: 12, sh: 9 };

  it.each([0, 90, 180, 270] as Rotation[])(
    "un trozo del original girado %i° vuelve al mismo trozo",
    (r) => {
      // Esquinas del trozo en la imagen girada.
      const a = forward(original.sx, original.sy, r, W, H);
      const b = forward(original.sx + original.sw - 1, original.sy + original.sh - 1, r, W, H);
      const seen = {
        sx: Math.min(a.x, b.x),
        sy: Math.min(a.y, b.y),
        sw: Math.abs(a.x - b.x) + 1,
        sh: Math.abs(a.y - b.y) + 1,
      };
      // `toSourceRect` recibe las medidas del ORIGINAL sin girar.
      expect(toSourceRect(seen, r, W, H)).toEqual(original);
    },
  );
});

describe("addRotation", () => {
  it("acumula giros y se mantiene entre 0 y 270", () => {
    expect(addRotation(0, 90)).toBe(90);
    expect(addRotation(270, 90)).toBe(0);
    expect(addRotation(0, -90)).toBe(270);
    expect(addRotation(90, -90)).toBe(0);
  });
});
