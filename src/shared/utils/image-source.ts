/**
 * Lectura y recorte de imágenes pesadas (50 MB o más) sin cargarlas enteras en
 * un lienzo de pantalla.
 *
 * El recortador trabaja con una copia reducida (`proxyUrl`, ~1600 px de lado
 * largo): es liviana y se mueve fluida. El recorte final se toma del ARCHIVO
 * original con `createImageBitmap(file, sx, sy, sw, sh, { resize… })`, que
 * escala directo al tamaño de salida; nunca se dibuja la foto completa a su
 * resolución original en un canvas, que es lo que falla en móviles con fotos
 * grandes.
 */

/** Lado largo (px) de la copia que se muestra en el recortador. */
export const PROXY_MAX_SIDE = 1600;

/** Por encima de esto muchos navegadores se quedan sin memoria al decodificar. */
export const MAX_PIXELS = 250_000_000;

export interface LoadedImage {
  /** Medidas reales del archivo original (ya con la orientación EXIF aplicada). */
  width: number;
  height: number;
  /** Copia reducida para el recortador. */
  proxyUrl: string;
  proxyWidth: number;
  proxyHeight: number;
  revoke: () => void;
}

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export class ImageReadError extends Error {}

const toPngBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));

/** Lee el archivo una sola vez y devuelve sus medidas y la copia reducida. */
export const loadImage = async (file: File): Promise<LoadedImage> => {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageReadError(
      "No se pudo leer la imagen. Prueba con otro archivo o con una versión más liviana.",
    );
  }

  const { width, height } = bitmap;
  if (width * height > MAX_PIXELS) {
    bitmap.close();
    throw new ImageReadError(
      `La imagen mide ${width}×${height} px y es demasiado grande para procesarla en el navegador.`,
    );
  }

  const scale = Math.min(1, PROXY_MAX_SIDE / Math.max(width, height));
  const proxyWidth = Math.max(1, Math.round(width * scale));
  const proxyHeight = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = proxyWidth;
  canvas.height = proxyHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new ImageReadError("Tu navegador no permite procesar imágenes.");
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, proxyWidth, proxyHeight);
  bitmap.close();

  const blob = await toPngBlob(canvas);
  canvas.width = canvas.height = 0;
  if (!blob) throw new ImageReadError("No se pudo preparar la imagen para recortar.");

  const proxyUrl = URL.createObjectURL(blob);
  return {
    width,
    height,
    proxyUrl,
    proxyWidth,
    proxyHeight,
    revoke: () => URL.revokeObjectURL(proxyUrl),
  };
};

/** Giros en sentido horario, en grados. */
export type Rotation = 0 | 90 | 180 | 270;

/** Suma `delta` grados (múltiplo de 90) a un giro y lo mantiene en 0–270. */
export const addRotation = (current: Rotation, delta: 90 | -90): Rotation =>
  ((((current + delta) % 360) + 360) % 360) as Rotation;

/**
 * Gira la copia reducida del recortador `delta` grados y devuelve una imagen
 * nueva con las medidas ya intercambiadas. NO toca el archivo original: el giro
 * se aplica al recorte final con `cropFromFile`.
 */
export const rotateLoaded = async (
  image: LoadedImage,
  delta: 90 | -90,
): Promise<LoadedImage> => {
  const source = new Image();
  source.src = image.proxyUrl;
  await source.decode();

  const canvas = document.createElement("canvas");
  canvas.width = image.proxyHeight;
  canvas.height = image.proxyWidth;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageReadError("Tu navegador no permite procesar imágenes.");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((delta * Math.PI) / 180);
  ctx.drawImage(source, -image.proxyWidth / 2, -image.proxyHeight / 2);

  const blob = await toPngBlob(canvas);
  canvas.width = canvas.height = 0;
  if (!blob) throw new ImageReadError("No se pudo girar la imagen.");

  const proxyUrl = URL.createObjectURL(blob);
  return {
    width: image.height,
    height: image.width,
    proxyUrl,
    proxyWidth: image.proxyHeight,
    proxyHeight: image.proxyWidth,
    revoke: () => URL.revokeObjectURL(proxyUrl),
  };
};

/**
 * Pasa un recorte hecho sobre la imagen ya girada (`rotation`) al mismo trozo
 * del archivo original, que sigue sin girar. `width`/`height` son las medidas
 * del original.
 */
export const toSourceRect = (
  rect: CropRect,
  rotation: Rotation,
  width: number,
  height: number,
): CropRect => {
  switch (rotation) {
    case 90:
      return { sx: rect.sy, sy: height - rect.sx - rect.sw, sw: rect.sh, sh: rect.sw };
    case 180:
      return { sx: width - rect.sx - rect.sw, sy: height - rect.sy - rect.sh, sw: rect.sw, sh: rect.sh };
    case 270:
      return { sx: width - rect.sy - rect.sh, sy: rect.sx, sw: rect.sh, sh: rect.sw };
    default:
      return rect;
  }
};

/**
 * Recorta `rect` (px de la imagen vista, ya girada `rotation`) del archivo y lo
 * deja en `out` px exactos.
 */
export const cropFromFile = async (
  file: File,
  rect: CropRect,
  out: { width: number; height: number },
  rotation: Rotation = 0,
  /** Medidas del archivo ORIGINAL (sin girar); necesarias si `rotation` ≠ 0. */
  source?: { width: number; height: number },
): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement("canvas");
  canvas.width = out.width;
  canvas.height = out.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageReadError("Tu navegador no permite procesar imágenes.");
  ctx.imageSmoothingQuality = "high";

  // Con giro de 90/270 el trozo del original tiene los lados cambiados.
  const swapped = rotation === 90 || rotation === 270;
  const from =
    rotation === 0 || !source
      ? rect
      : toSourceRect(rect, rotation, source.width, source.height);
  const bitmapSize = swapped
    ? { width: out.height, height: out.width }
    : { width: out.width, height: out.height };

  // El trozo se dibuja girado alrededor del centro del lienzo de salida.
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-bitmapSize.width / 2, -bitmapSize.height / 2);

  try {
    const bitmap = await createImageBitmap(file, from.sx, from.sy, from.sw, from.sh, {
      resizeWidth: bitmapSize.width,
      resizeHeight: bitmapSize.height,
      resizeQuality: "high",
    });
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
  } catch {
    // Navegadores sin recorte en `createImageBitmap`: se decodifica completo.
    const full = await createImageBitmap(file);
    ctx.drawImage(full, from.sx, from.sy, from.sw, from.sh, 0, 0, bitmapSize.width, bitmapSize.height);
    full.close();
  }
  return canvas;
};

/** `canvas.toBlob` como promesa; el JPEG se aplana sobre blanco (no admite transparencia). */
export const canvasEncoder =
  (canvas: HTMLCanvasElement) =>
  (mime: string, quality?: number): Promise<Blob | null> => {
    let source = canvas;
    if (mime === "image/jpeg") {
      source = document.createElement("canvas");
      source.width = canvas.width;
      source.height = canvas.height;
      const ctx = source.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, source.width, source.height);
        ctx.drawImage(canvas, 0, 0);
      }
    }
    return new Promise((resolve) => source.toBlob(resolve, mime, quality));
  };
