import { toRichHtml } from "@/shared/utils/rich-text";

/**
 * Parte el contenido de una página informativa en bandas de color según sus
 * encabezados. No cambia ni añade texto.
 */
export type BandTone = "paper" | "cream" | "sand" | "brick" | "ink";

export interface InfoBand {
  /** Ancla de la banda. */
  id: string;
  tone: BandTone;
  /** Texto del encabezado; vacío en la entrada. */
  title: string;
  /** HTML saneado, con las clases `nf-*`. */
  html: string;
  intro: boolean;
  end: boolean;
}

export interface InfoBands {
  bands: InfoBand[];
  /** Más de 6 secciones: bandas más compactas. */
  dense: boolean;
  /** Las secciones se pueden numerar (ninguna trae ya su número). */
  numbered: boolean;
}

const HEADING = /^H[2-4]$/;
const LIGHT: BandTone[] = ["paper", "cream", "sand"];

const hasContent = (node: Node): boolean =>
  !!node.textContent?.trim() || (node instanceof Element && (node.matches("hr, table") || !!node.querySelector("hr, table")));

export function splitInfoBands(content: string | null | undefined, pageTitle = ""): InfoBands {
  const doc = new DOMParser().parseFromString(toRichHtml(content), "text/html");
  const body = doc.body;

  /* El encabezado que solo repite el título de la página ya lo pinta la cabecera. */
  const first = body.firstElementChild;
  if (first && /^H[1-4]$/.test(first.tagName) && first.textContent?.trim().toLowerCase() === pageTitle.trim().toLowerCase()) {
    first.remove();
  }

  body.querySelectorAll("table").forEach((table) => {
    const wrap = doc.createElement("div");
    wrap.className = "nf-table";
    wrap.tabIndex = 0;
    table.replaceWith(wrap);
    wrap.append(table);
  });

  const tag = ["H2", "H3", "H4"].find((t) => [...body.children].some((el) => el.tagName === t));
  const groups: ChildNode[][] = [[]];
  body.childNodes.forEach((node) => {
    const element = node instanceof Element;
    if (tag && element && node.tagName === tag && node.textContent?.trim()) {
      node.classList.add("nf-title");
      groups.push([node]);
    } else if ((element && !HEADING.test(node.tagName)) || node.textContent?.trim()) {
      groups[groups.length - 1]!.push(node);
    }
  });
  const intro = groups[0]!.some(hasContent);
  if (!intro) groups.shift();

  const total = groups.length - (intro ? 1 : 0);
  const titles = groups.slice(intro ? 1 : 0).map((g) => g[0]?.textContent?.trim() ?? "");

  const bands = groups.map((group, i): InfoBand => {
    const isIntro = intro && i === 0;
    const end = !isIntro && i === groups.length - 1;
    const col = doc.createElement("div");
    col.append(...group);
    decorate(col, isIntro);
    const tone: BandTone = end
      ? "ink"
      : isIntro
        ? "paper"
        : total <= 5 && col.querySelector(":scope > ol")
          ? "brick"
          : LIGHT[(intro ? i : i + 1) % 3]!;
    return {
      id: `seccion-${i + 1}`,
      tone,
      title: isIntro ? "" : (col.querySelector(":scope > .nf-title")?.textContent?.trim() ?? ""),
      html: col.innerHTML,
      intro: isIntro,
      end,
    };
  });

  return { bands, dense: total > 6, numbered: total > 1 && !titles.some((t) => /^\d/.test(t)) };
}

/** Clases de presentación según la forma del contenido. */
function decorate(col: HTMLElement, intro: boolean) {
  const p = intro ? col.querySelector(":scope > p:first-child") : null;
  if (p) {
    const text = p.textContent ?? "";
    const only = p.children.length === 1 ? p.firstElementChild : null;
    const tagged = only?.tagName === "EM" && only.textContent === text && text.length < 90;
    if (tagged) p.classList.add("nf-tag");
    else if (text.length > 240) p.classList.add("nf-long");
  }
  col.querySelectorAll("li > strong:first-child, li > p:first-child > strong:first-child").forEach((strong) => {
    if (!strong.previousSibling && /:\s*$/.test(strong.textContent ?? "")) strong.classList.add("nf-lead");
  });
  col.querySelectorAll<HTMLOListElement>(":scope > ol").forEach((list) => {
    const items = [...list.children] as HTMLElement[];
    items.forEach((li, i) => li.setAttribute("style", `--i:${Math.min(i, 6)}`));
    if (
      items.length > 1 &&
      items.length < 5 &&
      !list.querySelector("ul, ol, table") &&
      items.every((li) => (li.textContent ?? "").length < 160)
    ) {
      list.classList.add("nf-row");
    }
  });
}

type Rgb = number[];

const rgb = (color: string): Rgb => {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (color.match(/[\d.]+/g) ?? ["0", "0", "0", "0"]).map(Number);
};

const luminance = (color: Rgb): number =>
  color.slice(0, 3).reduce((total, channel, i) => {
    const v = channel / 255;
    const linear = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return total + linear * [0.2126, 0.7152, 0.0722][i]!;
  }, 0);

const ratio = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};

const backgroundOf = (element: Element | null): Rgb => {
  for (let el = element; el; el = el.parentElement) {
    const color = rgb(getComputedStyle(el).backgroundColor);
    if (color.length < 4 || color[3]! > 0.9) return color;
  }
  return [255, 255, 255];
};

/**
 * Respeta lo elegido en el editor y solo quita un color cuando no se leería
 * sobre el fondo donde cayó. Se llama con las bandas ya montadas en la página.
 */
export function honorColors(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[style*="color"]').forEach((el) => {
    if (!el.style.color && !el.style.backgroundColor) return;
    const background = backgroundOf(el);
    if (el.style.color && ratio(rgb(getComputedStyle(el).color), background) < 2.6) el.style.color = "";
    if (el.style.backgroundColor && !el.style.color) {
      el.style.color = ratio([31, 26, 20], background) > ratio([255, 255, 255], background) ? "#1f1a14" : "#fff";
    }
  });
  /* El interlineado llega en un <span>; para que se note va en todo el párrafo. */
  root.querySelectorAll<HTMLElement>('span[style*="line-height"]').forEach((span) => {
    const block = span.closest<HTMLElement>("p, h2, h3, h4");
    if (block && block.textContent === span.textContent) block.style.lineHeight = span.style.lineHeight;
  });
}
