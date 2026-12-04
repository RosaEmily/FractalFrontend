/** Lógica pura de las ayudas de edición del contenido (sin Vue, fácil de probar). */

/** "Política de Privacidad" → "politica-de-privacidad": sin tildes, minúsculas y guiones. */
export const slugify = (text: string | null | undefined, max = 80): string =>
  (text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");

/**
 * Agrega `https://` cuando el enlace no trae esquema ("facebook.com/x" → "https://facebook.com/x").
 * No cambia otros esquemas (`http://`, `mailto:`): la regla de validación decide si son válidos.
 */
export const normalizeUrl = <T>(value: T): T | string => {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (!text) return text;
  if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return text;
  return `https://${text.replace(/^\/+/, "")}`;
};

/** Dominio → nombre de plataforma tal como lo espera el icono del pie de página. */
const PLATFORMS: [string, string[]][] = [
  ["instagram", ["instagram.com"]],
  ["facebook", ["facebook.com", "fb.com", "fb.me"]],
  ["linkedin", ["linkedin.com"]],
  ["tiktok", ["tiktok.com"]],
  ["youtube", ["youtube.com", "youtu.be"]],
  ["x", ["x.com", "twitter.com"]],
  ["whatsapp", ["wa.me", "whatsapp.com"]],
];

/** Devuelve la plataforma de una URL por su dominio, o `null` si no se reconoce. */
export const detectPlatform = (
  url: string | null | undefined,
): string | null => {
  const text = (url ?? "").trim();
  if (!text) return null;
  let host: string;
  try {
    host = new URL(String(normalizeUrl(text))).hostname.toLowerCase();
  } catch {
    return null;
  }
  const match = PLATFORMS.find(([, domains]) =>
    domains.some((domain) => host === domain || host.endsWith(`.${domain}`)),
  );
  return match ? match[0] : null;
};

/** Siguiente número de orden: el mayor existente + 1 (1 si no hay ninguno). */
export const nextOrder = (orders: (number | null | undefined)[]): number =>
  orders.reduce<number>((max, order) => Math.max(max, order ?? 0), 0) + 1;
