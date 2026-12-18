/**
 * Reglas para decidir qué hacer con una imagen elegida según las medidas que
 * pide el formulario. Funciones puras: no tocan el DOM, se prueban con vitest.
 */

export interface ImageSpec {
  /** Medidas exactas de salida (px). Van las dos o ninguna. */
  width?: number;
  height?: number;
  /** Proporción ancho/alto cuando no hay medidas exactas (16 / 9). */
  ratio?: number;
  /** Ancho mínimo de la imagen final (solo con `ratio`). */
  minWidth?: number;
  /** Ancho máximo de la imagen final: si la original es mayor, se reduce (solo con `ratio`). */
  maxWidth?: number;
}

export interface CropPlan {
  action: "crop";
  /** Proporción fija del recuadro. */
  aspect: number;
  /** Ancho mínimo (px de la imagen original) que debe tener el recorte. */
  minCropWidth: number;
}

export type ImagePlan =
  | { action: "accept" }
  | { action: "resize"; width: number; height: number }
  | CropPlan
  | { action: "reject"; reason: string };

/** Diferencia relativa de proporción que se considera «la misma». */
export const RATIO_TOLERANCE = 0.005;

/**
 * Una imagen chica se amplía para llegar a la medida pedida, pero no más de
 * esta cantidad de veces: pasado eso queda tan borrosa que no sirve.
 */
export const MAX_UPSCALE = 4;

const isExact = (spec: ImageSpec): spec is Required<Pick<ImageSpec, "width" | "height">> & ImageSpec =>
  !!spec.width && !!spec.height;

/** Proporción pedida, o null si el formulario no pide ninguna. */
export const specAspect = (spec: ImageSpec): number | null => {
  if (isExact(spec)) return spec.width / spec.height;
  return spec.ratio ?? null;
};

/** ¿El campo debe recortar? Solo si pide medidas o proporción. */
export const needsCrop = (spec: ImageSpec): boolean => specAspect(spec) !== null;

/** Medidas finales para un recorte de `cropWidth` px de ancho (en la imagen original). */
export const outputSize = (
  spec: ImageSpec,
  cropWidth: number,
): { width: number; height: number } => {
  if (isExact(spec)) return { width: spec.width, height: spec.height };
  const aspect = spec.ratio ?? 1;
  // Un recorte más angosto que el mínimo se amplía hasta `minWidth`.
  const wide = Math.max(cropWidth, spec.minWidth ?? 0);
  const width = Math.max(1, Math.round(Math.min(wide, spec.maxWidth ?? wide)));
  return { width, height: Math.max(1, Math.round(width / aspect)) };
};

const sameRatio = (a: number, b: number) => Math.abs(a - b) / b <= RATIO_TOLERANCE;

/** Qué hacer con una imagen de `width`×`height` px. */
export const planImage = (
  image: { width: number; height: number },
  spec: ImageSpec,
): ImagePlan => {
  const aspect = specAspect(spec);
  if (aspect === null) return { action: "accept" };

  const { width: w, height: h } = image;
  const same = sameRatio(w / h, aspect);

  if (isExact(spec)) {
    const minCropWidth = Math.ceil(spec.width / MAX_UPSCALE);
    if (w < minCropWidth || h < Math.ceil(spec.height / MAX_UPSCALE)) {
      return tooSmall(w, h, `${spec.width}×${spec.height} px`);
    }
    if (w === spec.width && h === spec.height) return { action: "accept" };
    if (same) return { action: "resize", width: spec.width, height: spec.height };
    // Si una medida no alcanza, el recorte se amplía a lo pedido.
    return { action: "crop", aspect, minCropWidth };
  }

  const minCropWidth = Math.ceil((spec.minWidth ?? 1) / MAX_UPSCALE);
  if (w < minCropWidth) return tooSmall(w, h, `${spec.minWidth} px de ancho`);
  if (same) {
    if ((spec.maxWidth && w > spec.maxWidth) || (spec.minWidth && w < spec.minWidth)) {
      return outputPlan(spec, w);
    }
    return { action: "accept" };
  }
  return { action: "crop", aspect, minCropWidth };
};

const tooSmall = (w: number, h: number, needed: string): ImagePlan => ({
  action: "reject",
  reason: `La imagen mide ${w}×${h} px y es demasiado chica para llegar a ${needed}: quedaría borrosa. Usa una más grande.`,
});

const outputPlan = (spec: ImageSpec, cropWidth: number): ImagePlan => ({
  action: "resize",
  ...outputSize(spec, cropWidth),
});

/** Texto corto para el aviso del campo: «1200×675 px» o «proporción 16:9». */
export const describeSpec = (spec: ImageSpec): string | null => {
  if (isExact(spec)) return `${spec.width}×${spec.height} px`;
  if (spec.ratio) {
    const parts = [`proporción ${formatRatio(spec.ratio)}`];
    if (spec.minWidth) parts.push(`mínimo ${spec.minWidth} px de ancho`);
    if (spec.maxWidth) parts.push(`máximo ${spec.maxWidth} px de ancho`);
    return parts.join(", ");
  }
  return null;
};

/** Medidas en trozos cortos para mostrarlas como etiquetas: «16:9», «840–1920 px de ancho». */
export const specChips = (spec: ImageSpec): string[] => {
  if (isExact(spec)) return [`${spec.width}×${spec.height} px`];
  if (!spec.ratio) return [];
  const chips = [formatRatio(spec.ratio)];
  if (spec.minWidth && spec.maxWidth) chips.push(`${spec.minWidth}–${spec.maxWidth} px de ancho`);
  else if (spec.minWidth) chips.push(`mínimo ${spec.minWidth} px de ancho`);
  else if (spec.maxWidth) chips.push(`máximo ${spec.maxWidth} px de ancho`);
  return chips;
};

const formatRatio = (ratio: number): string => {
  for (let d = 1; d <= 20; d++) {
    const n = Math.round(ratio * d);
    if (n > 0 && Math.abs(n / d - ratio) < 0.002) return `${n}:${d}`;
  }
  return ratio.toFixed(2);
};
