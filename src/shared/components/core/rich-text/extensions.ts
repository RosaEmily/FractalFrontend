import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { safeHref } from "@/shared/utils/safe-url";

/**
 * Ancho de columna: el editor lo guarda como `colwidth` (arreglo, uno por columna que
 * ocupa la celda); en el HTML se guarda como `width="px"` (suma), que es lo que
 * conserva la API. Al leer, se reparte en partes iguales si la celda abarca varias.
 */
const colwidthAttr = {
  default: null,
  parseHTML: (el: HTMLElement) => {
    const w = parseInt(el.getAttribute("width") ?? "", 10);
    if (!Number.isFinite(w) || w < 30 || w > 1200) return null;
    const span = Math.min(Math.max(parseInt(el.getAttribute("colspan") ?? "1", 10) || 1, 1), 6);
    return Array.from({ length: span }, () => Math.round(w / span));
  },
  renderHTML: (attrs: { colwidth?: number[] | null }) => {
    const total = (attrs.colwidth ?? []).reduce((a, b) => a + (Number(b) || 0), 0);
    return total >= 30 && total <= 1200 ? { width: String(Math.round(total)) } : {};
  },
};
const withWidth = { addAttributes(this: { parent?: () => Record<string, unknown> }) { return { ...this.parent?.(), colwidth: colwidthAttr }; } };

/** Extensiones del editor: solo lo declarado aquí existe en el esquema del documento. */
export const buildExtensions = (placeholder: string) => [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] }, // el h1 es el título de la página
    codeBlock: false,
    hardBreak: false,
    link: {
      openOnClick: false,
      autolink: false,
      linkOnPaste: false,
      HTMLAttributes: { target: null, rel: null },
      isAllowedUri: (url) => !!safeHref(url),
    },
  }),
  TextStyleKit,
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  Table.configure({ resizable: true, cellMinWidth: 60 }),
  TableRow,
  TableHeader.extend(withWidth),
  TableCell.extend(withWidth),
  Subscript,
  Superscript,
  Placeholder.configure({ placeholder }),
  CharacterCount,
];
