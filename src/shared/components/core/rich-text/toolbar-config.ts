import type { Editor } from "@tiptap/vue-3";
import {
  mdiCodeTags,
  mdiFormatAlignCenter,
  mdiFormatAlignJustify,
  mdiFormatAlignLeft,
  mdiFormatAlignRight,
  mdiFormatBold,
  mdiFormatItalic,
  mdiFormatListBulleted,
  mdiFormatListNumbered,
  mdiFormatQuoteClose,
  mdiFormatStrikethrough,
  mdiFormatSubscript,
  mdiFormatSuperscript,
  mdiFormatUnderline,
  mdiMinus,
  mdiTableColumnPlusAfter,
  mdiTableColumnPlusBefore,
  mdiTableColumnRemove,
  mdiTableHeadersEye,
  mdiTableMergeCells,
  mdiTableRemove,
  mdiTableRowPlusAfter,
  mdiTableRowPlusBefore,
  mdiTableRowRemove,
  mdiTableSplitCell,
} from "@mdi/js";
import { RICH_FONTS, RICH_FONT_SIZES, RICH_LINE_HEIGHTS } from "@/shared/utils/rich-text";

export type IsActive = (name: string, attrs?: Record<string, unknown>) => boolean;
export type Chain = () => ReturnType<Editor["chain"]> | undefined;

export const blockOptions = [
  { label: "Párrafo", value: "p" },
  { label: "Subtítulo", value: "2" },
  { label: "Sección", value: "3" },
  { label: "Subsección", value: "4" },
];
export const fontOptions = RICH_FONTS.map((f) => ({ label: f.label, value: f.value }));
export const sizeOptions = RICH_FONT_SIZES.map((n) => ({ label: `${n}`, value: `${n}px` }));
export const lineOptions = RICH_LINE_HEIGHTS.map((l) => ({ label: l.label, value: l.value }));

export const aligns = [
  { label: "Alinear a la izquierda", icon: mdiFormatAlignLeft, value: "left" },
  { label: "Centrar", icon: mdiFormatAlignCenter, value: "center" },
  { label: "Alinear a la derecha", icon: mdiFormatAlignRight, value: "right" },
  { label: "Justificar", icon: mdiFormatAlignJustify, value: "justify" },
];

export const createMarks = (is: IsActive, chain: Chain) => [
  { label: "Negrita (Ctrl+B)", icon: mdiFormatBold, active: () => is("bold"), run: () => chain()?.toggleBold().run() },
  { label: "Cursiva (Ctrl+I)", icon: mdiFormatItalic, active: () => is("italic"), run: () => chain()?.toggleItalic().run() },
  { label: "Subrayado (Ctrl+U)", icon: mdiFormatUnderline, active: () => is("underline"), run: () => chain()?.toggleUnderline().run() },
  { label: "Tachado", icon: mdiFormatStrikethrough, active: () => is("strike"), run: () => chain()?.toggleStrike().run() },
  { label: "Subíndice", icon: mdiFormatSubscript, active: () => is("subscript"), run: () => chain()?.toggleSubscript().run() },
  { label: "Superíndice", icon: mdiFormatSuperscript, active: () => is("superscript"), run: () => chain()?.toggleSuperscript().run() },
  { label: "Código en línea", icon: mdiCodeTags, active: () => is("code"), run: () => chain()?.toggleCode().run() },
];

export const createBlocks = (is: IsActive, chain: Chain) => [
  { label: "Lista con viñetas", icon: mdiFormatListBulleted, active: () => is("bulletList"), run: () => chain()?.toggleBulletList().run() },
  { label: "Lista numerada", icon: mdiFormatListNumbered, active: () => is("orderedList"), run: () => chain()?.toggleOrderedList().run() },
  { label: "Cita", icon: mdiFormatQuoteClose, active: () => is("blockquote"), run: () => chain()?.toggleBlockquote().run() },
  { label: "Línea separadora", icon: mdiMinus, active: () => false, run: () => chain()?.setHorizontalRule().run() },
];

export const createTableTools = (chain: Chain) => [
  { label: "Fila arriba", icon: mdiTableRowPlusBefore, run: () => chain()?.addRowBefore().run() },
  { label: "Fila abajo", icon: mdiTableRowPlusAfter, run: () => chain()?.addRowAfter().run() },
  { label: "Eliminar fila", icon: mdiTableRowRemove, run: () => chain()?.deleteRow().run() },
  { label: "Columna a la izquierda", icon: mdiTableColumnPlusBefore, run: () => chain()?.addColumnBefore().run() },
  { label: "Columna a la derecha", icon: mdiTableColumnPlusAfter, run: () => chain()?.addColumnAfter().run() },
  { label: "Eliminar columna", icon: mdiTableColumnRemove, run: () => chain()?.deleteColumn().run() },
  { label: "Fila de encabezado", icon: mdiTableHeadersEye, run: () => chain()?.toggleHeaderRow().run() },
  { label: "Combinar celdas", icon: mdiTableMergeCells, run: () => chain()?.mergeCells().run() },
  { label: "Dividir celda", icon: mdiTableSplitCell, run: () => chain()?.splitCell().run() },
  { label: "Eliminar tabla", icon: mdiTableRemove, run: () => chain()?.deleteTable().run() },
];
