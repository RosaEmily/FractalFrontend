/**
 * Codifica la imagen final para que pese lo que permite el formulario.
 *
 * `encode` es `canvas.toBlob` envuelto en promesa; se inyecta para poder probar
 * la lógica sin un canvas real (jsdom no lo trae).
 */
export type BlobEncoder = (mime: string, quality?: number) => Promise<Blob | null>;

export interface EncodeOptions {
  /** Formato preferido (el de la imagen original). */
  mime: string;
  /** Peso máximo en KB. */
  maxKb: number;
  /** Formatos aceptados por el campo; si el preferido no cabe se prueban estos. */
  allowed: string[];
}

const LOSSY = ["image/jpeg", "image/webp"];
const QUALITIES = [0.92, 0.85, 0.75, 0.65, 0.55, 0.45];

/** Primer resultado que cabe en `maxKb`, o null si ningún formato aceptado lo logra. */
export const encodeWithin = async (
  encode: BlobEncoder,
  { mime, maxKb, allowed }: EncodeOptions,
): Promise<Blob | null> => {
  const limit = maxKb * 1024;
  const order = [mime, ...allowed.filter((m) => m !== mime && m !== "image/svg+xml")];

  for (const type of order) {
    if (!allowed.includes(type)) continue;
    const qualities = LOSSY.includes(type) ? QUALITIES : [undefined];
    for (const quality of qualities) {
      const blob = await encode(type, quality);
      // El navegador devuelve PNG si no soporta el formato pedido: se descarta.
      if (!blob || blob.type !== type) break;
      if (blob.size <= limit) return blob;
    }
  }
  return null;
};

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Nombre original con la extensión del formato final. */
export const renameForMime = (name: string, mime: string): string => {
  const base = name.replace(/\.[^.]+$/, "") || "imagen";
  return `${base}.${EXTENSIONS[mime] ?? "jpg"}`;
};
