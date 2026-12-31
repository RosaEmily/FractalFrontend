import type { PageMeta } from "../interface/meta";

const DEFAULT_TITLE = "Fractal Studio";
const DEFAULT_ICON = "/FractalFrontend/favicon.png";

export const applyPageMeta = (meta: PageMeta = {}) => {
  // TITLE
  document.title = meta.base?.title
    ? `${meta.base.title} | ${DEFAULT_TITLE}`
    : DEFAULT_TITLE;

  // ICON
  setFavicon(meta.base?.icon || DEFAULT_ICON);

  // BASE META TAGS
  applyNamedMeta({
    description: meta.base?.description,
    keywords: meta.base?.keywords,
  });

  // OPEN GRAPH
  applyPropertyMeta("og", {
    title: document.title,
    description: meta.base?.description,
    ...meta.og,
  });

  // TWITTER
  applyNamedMeta(
    Object.entries(meta.twitter || {}).reduce(
      (acc, [key, value]) => {
        acc[`twitter:${key}`] = value;
        return acc;
      },
      {} as Record<string, string>,
    ),
  );

  // CUSTOM META
  if (meta.custom) {
    applyNamedMeta(meta.custom);
  }
};

/** Texto plano y corto para la meta descripción, a partir de un texto o HTML del panel. */
export const excerpt = (html?: string | null, max = 155) => {
  const { body } = new DOMParser().parseFromString((html ?? "").replace(/<\/(p|li|div)>|<br\s*\/?>/gi, "$& "), "text/html");
  // Un encabezado repite el título de la página.
  body.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => h.remove());
  const text = (body.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text;
};

/** La dirección que Google debe indexar: sin filtros ni parámetros. */
export const setCanonical = (path: string) => {
  const link = document.querySelector("link[rel='canonical']") || document.createElement("link");
  link.setAttribute("rel", "canonical");
  link.setAttribute("href", `${window.location.origin}${path}`);
  document.head.appendChild(link);
};

const applyNamedMeta = (meta: object) => {
  Object.entries(meta).forEach(([name, content]) => {
    if (!content) return;

    const tag =
      document.querySelector(`meta[name="${name}"]`) ||
      document.createElement("meta");

    tag.setAttribute("name", name);
    tag.setAttribute("content", String(content));

    document.head.appendChild(tag);
  });
};

const applyPropertyMeta = (prefix: string, meta?: object) => {
  if (!meta) return;

  Object.entries(meta).forEach(([key, value]) => {
    if (!value) return;

    const property = `${prefix}:${key}`;

    const tag =
      document.querySelector(`meta[property="${property}"]`) ||
      document.createElement("meta");

    tag.setAttribute("property", property);
    tag.setAttribute("content", String(value));

    document.head.appendChild(tag);
  });
};

const setFavicon = (icon: string) => {
  const link =
    document.querySelector("link[rel='icon']") ||
    document.createElement("link");

  link.setAttribute("rel", "icon");
  link.setAttribute("href", icon);

  document.head.appendChild(link);
};
