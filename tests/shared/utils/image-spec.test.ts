import { describe, expect, it } from "vitest";
import {
  describeSpec,
  needsCrop,
  outputSize,
  planImage,
  specAspect,
  specChips,
} from "@/shared/utils/image-spec";

describe("planImage con medidas exactas", () => {
  const spec = { width: 1200, height: 675 };

  it("acepta una imagen que ya mide justo lo pedido", () => {
    expect(planImage({ width: 1200, height: 675 }, spec)).toEqual({ action: "accept" });
  });

  it("reduce sola una imagen más grande con la misma proporción", () => {
    expect(planImage({ width: 2400, height: 1350 }, spec)).toEqual({
      action: "resize",
      width: 1200,
      height: 675,
    });
  });

  it("pide recorte cuando la proporción es otra", () => {
    expect(planImage({ width: 3000, height: 2000 }, spec)).toEqual({
      action: "crop",
      aspect: 1200 / 675,
      minCropWidth: 300,
    });
  });

  it("amplía sola una imagen chica con la misma proporción", () => {
    expect(planImage({ width: 800, height: 450 }, spec)).toEqual({
      action: "resize",
      width: 1200,
      height: 675,
    });
  });

  it("deja recortar una imagen chica y la amplía a lo pedido", () => {
    expect(planImage({ width: 800, height: 400 }, spec)).toEqual({
      action: "crop",
      aspect: 1200 / 675,
      minCropWidth: 300,
    });
  });

  it("rechaza solo si habría que ampliarla más de 4 veces", () => {
    const plan = planImage({ width: 200, height: 100 }, spec);
    expect(plan.action).toBe("reject");
    expect(plan).toMatchObject({ reason: expect.stringContaining("1200×675") });
  });
});

describe("planImage con proporción", () => {
  const spec = { ratio: 16 / 9, minWidth: 1280, maxWidth: 1920 };

  it("acepta la proporción correcta dentro del rango", () => {
    expect(planImage({ width: 1600, height: 900 }, spec)).toEqual({ action: "accept" });
  });

  it("reduce al ancho máximo cuando se pasa", () => {
    expect(planImage({ width: 3840, height: 2160 }, spec)).toEqual({
      action: "resize",
      width: 1920,
      height: 1080,
    });
  });

  it("amplía al ancho mínimo si la proporción es la correcta", () => {
    expect(planImage({ width: 1000, height: 562 }, spec)).toEqual({
      action: "resize",
      width: 1280,
      height: 720,
    });
  });

  it("rechaza solo si habría que ampliarla más de 4 veces", () => {
    expect(planImage({ width: 300, height: 169 }, spec).action).toBe("reject");
  });

  it("pide recorte con otra proporción y fija el mínimo", () => {
    expect(planImage({ width: 3000, height: 2000 }, spec)).toEqual({
      action: "crop",
      aspect: 16 / 9,
      minCropWidth: 320,
    });
  });

  it("tolera una diferencia de proporción de medio punto porcentual", () => {
    expect(planImage({ width: 1600, height: 901 }, spec).action).toBe("accept");
  });
});

describe("sin medidas", () => {
  it("no recorta ni toca nada", () => {
    expect(needsCrop({})).toBe(false);
    expect(specAspect({ minWidth: 500 })).toBeNull();
    expect(planImage({ width: 10, height: 10 }, {})).toEqual({ action: "accept" });
  });
});

describe("outputSize y describeSpec", () => {
  it("las medidas exactas no dependen del recorte", () => {
    expect(outputSize({ width: 400, height: 400 }, 3000)).toEqual({ width: 400, height: 400 });
  });

  it("con proporción usa el ancho del recorte con tope en el máximo", () => {
    expect(outputSize({ ratio: 2, maxWidth: 1000 }, 1500)).toEqual({ width: 1000, height: 500 });
    expect(outputSize({ ratio: 2, maxWidth: 1000 }, 800)).toEqual({ width: 800, height: 400 });
    expect(outputSize({ ratio: 2, minWidth: 600 }, 400)).toEqual({ width: 600, height: 300 });
  });

  it("describe lo que pide el campo", () => {
    expect(describeSpec({ width: 400, height: 400 })).toBe("400×400 px");
    expect(describeSpec({ ratio: 16 / 9, minWidth: 1280 })).toBe(
      "proporción 16:9, mínimo 1280 px de ancho",
    );
    expect(describeSpec({})).toBeNull();
  });
});

describe("specChips", () => {
  it("parte las medidas en etiquetas cortas", () => {
    expect(specChips({ ratio: 16 / 9, minWidth: 840, maxWidth: 1920 })).toEqual([
      "16:9",
      "840–1920 px de ancho",
    ]);
    expect(specChips({ width: 400, height: 400 })).toEqual(["400×400 px"]);
    expect(specChips({})).toEqual([]);
  });
});
