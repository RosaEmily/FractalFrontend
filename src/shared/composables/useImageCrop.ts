import { onBeforeUnmount, ref } from "vue";
import { useToastStore } from "@/shared/stores/useToastStore";
import {
  describeSpec,
  needsCrop,
  outputSize,
  planImage,
  MAX_UPSCALE,
  type CropPlan,
  type ImageSpec,
} from "@/shared/utils/image-spec";
import { encodeWithin, renameForMime } from "@/shared/utils/image-encode";
import {
  ImageReadError,
  addRotation,
  canvasEncoder,
  cropFromFile,
  loadImage,
  rotateLoaded,
  type CropRect,
  type LoadedImage,
  type Rotation,
} from "@/shared/utils/image-source";

export interface ImageCropOptions {
  spec: ImageSpec;
  /** Tipos MIME aceptados por el campo. */
  allowed: string[];
  /** Peso máximo de la imagen FINAL, en KB. */
  maxKb: number;
  /** Peso máximo del archivo ELEGIDO, en MB. */
  maxInputMb: number;
  /**
   * Abre SIEMPRE el recortador (medidas exactas), aunque la imagen ya cumpla:
   * para fotos de persona, donde quien sube quiere encuadrar.
   */
  alwaysCrop?: boolean;
}

interface Pending {
  file: File;
  image: LoadedImage;
  plan: CropPlan;
  /** Giro acumulado que el usuario aplicó en el recortador. */
  rotation: Rotation;
  /** Medidas del archivo original, sin girar. */
  source: { width: number; height: number };
}

/** Reducciones sucesivas cuando ni bajando la calidad la imagen cabe en `maxKb`. */
const SHRINK_STEPS = [1, 0.75, 0.55, 0.4];

/**
 * Procesa una imagen elegida según las medidas que pide el campo: la acepta,
 * la reduce o abre el recortador; en todos los casos la imagen final cabe en
 * `maxKb` y respeta las medidas. Funciona con archivos de decenas de MB (ver
 * `image-source.ts`).
 *
 * `start` devuelve el archivo listo cuando no hace falta recortar, o `null` si
 * se rechazó o quedó esperando el recorte (`pending`); entonces el recortador
 * llama a `confirm`.
 */
export function useImageCrop(options: () => ImageCropOptions) {
  const toast = useToastStore();
  const pending = ref<Pending | null>(null);
  const busy = ref(false);

  const discard = () => {
    pending.value?.image.revoke();
    pending.value = null;
  };

  const sizeOf = (image: LoadedImage) => ({ width: image.width, height: image.height });

  const fail = (detail: string) => toast.showToastError({ detail });

  /** Formato de salida: el del original si el campo lo acepta; si no, el primero aceptado. */
  const pickMime = (file: File, allowed: string[]) => {
    const raster = allowed.filter((m) => m !== "image/svg+xml");
    return raster.includes(file.type) ? file.type : (raster[0] ?? "image/jpeg");
  };

  const render = async (
    file: File,
    rect: CropRect,
    spec: ImageSpec,
    out: { width: number; height: number },
    turn?: { rotation: Rotation; source: { width: number; height: number } },
  ): Promise<File | null> => {
    const { allowed, maxKb } = options();
    const mime = pickMime(file, allowed);
    const exact = !!spec.width && !!spec.height;
    const floor = exact ? out.width : (spec.minWidth ?? 1);

    for (const step of exact ? [1] : SHRINK_STEPS) {
      const width = Math.round(out.width * step);
      if (width < floor && step !== 1) break;
      const size = {
        width,
        height: Math.max(1, Math.round((out.height * width) / out.width)),
      };
      const canvas = await cropFromFile(file, rect, size, turn?.rotation, turn?.source);
      const blob = await encodeWithin(canvasEncoder(canvas), { mime, maxKb, allowed });
      canvas.width = canvas.height = 0;
      if (blob) {
        return new File([blob], renameForMime(file.name, blob.type), {
          type: blob.type,
        });
      }
    }

    fail(
      `No se logró dejar la imagen en ${maxKb} KB manteniendo la calidad y las medidas. Prueba con una imagen más simple.`,
    );
    return null;
  };

  const start = async (file: File): Promise<File | null> => {
    const { spec, allowed, maxKb, maxInputMb, alwaysCrop } = options();
    discard();

    if (!allowed.includes(file.type)) {
      fail("Formato de imagen no permitido.");
      return null;
    }
    if (file.size > maxInputMb * 1024 * 1024) {
      fail(`La imagen no debe superar los ${maxInputMb} MB.`);
      return null;
    }
    // El SVG es vectorial: no se recorta, solo se acepta si pesa lo permitido.
    if (file.type === "image/svg+xml") {
      if (file.size > maxKb * 1024) {
        fail(`La imagen no debe superar los ${maxKb} KB.`);
        return null;
      }
      return file;
    }

    busy.value = true;
    let image: LoadedImage | null = null;
    try {
      image = await loadImage(file);
      const plan = planImage(image, spec);
      const full = { sx: 0, sy: 0, sw: image.width, sh: image.height };

      if (plan.action === "reject") {
        fail(plan.reason);
        return null;
      }
      if (plan.action === "crop") {
        pending.value = { file, image, plan, rotation: 0, source: sizeOf(image) };
        image = null;
        return null;
      }
      if (alwaysCrop && spec.width && spec.height) {
        const forced: CropPlan = {
          action: "crop",
          aspect: spec.width / spec.height,
          minCropWidth: Math.ceil(spec.width / MAX_UPSCALE),
        };
        pending.value = { file, image, plan: forced, rotation: 0, source: sizeOf(image) };
        image = null;
        return null;
      }

      const target =
        plan.action === "resize"
          ? { width: plan.width, height: plan.height }
          : { width: image.width, height: image.height };
      // Ya cumple las medidas y el peso: se sube el original, sin recodificar.
      if (plan.action === "accept" && file.size <= maxKb * 1024) return file;
      return await render(file, full, spec, target);
    } catch (error) {
      fail(
        error instanceof ImageReadError
          ? error.message
          : "No se pudo procesar la imagen.",
      );
      return null;
    } finally {
      image?.revoke();
      busy.value = false;
    }
  };

  const confirm = async (rect: CropRect): Promise<File | null> => {
    if (!pending.value) return null;
    const { file } = pending.value;
    busy.value = true;
    try {
      const { spec } = options();
      const { rotation, source } = pending.value;
      const result = await render(file, rect, spec, outputSize(spec, rect.sw), {
        rotation,
        source,
      });
      if (result) discard();
      return result;
    } catch (error) {
      fail(
        error instanceof ImageReadError
          ? error.message
          : "No se pudo procesar la imagen.",
      );
      return null;
    } finally {
      busy.value = false;
    }
  };

  /**
   * Gira la imagen del recortador 90° (la copia reducida al instante; el
   * archivo original se gira recién al confirmar el recorte).
   */
  const rotate = async (delta: 90 | -90) => {
    const current = pending.value;
    if (!current || busy.value) return;
    busy.value = true;
    try {
      const image = await rotateLoaded(current.image, delta);
      current.image.revoke();
      pending.value = {
        ...current,
        image,
        rotation: addRotation(current.rotation, delta),
      };
    } catch (error) {
      fail(
        error instanceof ImageReadError ? error.message : "No se pudo girar la imagen.",
      );
    } finally {
      busy.value = false;
    }
  };

  /** Texto «1200×675 px» para un recorte de `cropWidth` px de ancho. */
  const describeOutput = (cropWidth: number): string => {
    const { width, height } = outputSize(options().spec, cropWidth);
    return `${width}×${height} px`;
  };

  /** ¿Un recorte de `cropWidth` px hay que ampliarlo para llegar a la medida final? */
  const enlarges = (cropWidth: number): boolean =>
    outputSize(options().spec, cropWidth).width > cropWidth;

  /** Medidas que pide el campo, para mostrarlas en el texto de ayuda. */
  const requirement = () => describeSpec(options().spec);

  onBeforeUnmount(discard);

  return {
    pending,
    busy,
    start,
    confirm,
    rotate,
    cancel: discard,
    describeOutput,
    enlarges,
    requirement,
    needsCrop: () => needsCrop(options().spec),
  };
}
