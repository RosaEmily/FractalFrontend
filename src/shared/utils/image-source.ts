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

/** Recorta `rect` (px del original) del archivo y lo deja en `out` px exactos. */
export const cropFromFile = async (
  file: File,
  rect: CropRect,
  out: { width: number; height: number },
): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement("canvas");
  canvas.width = out.width;
  canvas.height = out.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageReadError("Tu navegador no permite procesar imágenes.");
  ctx.imageSmoothingQuality = "high";

  try {
    const bitmap = await createImageBitmap(file, rect.sx, rect.sy, rect.sw, rect.sh, {
      resizeWidth: out.width,
      resizeHeight: out.height,
      resizeQuality: "high",
    });
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
  } catch {
    // Navegadores sin recorte en `createImageBitmap`: se decodifica completo.
    const full = await createImageBitmap(file);
    ctx.drawImage(full, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, out.width, out.height);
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
