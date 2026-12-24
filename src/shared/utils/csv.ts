/**
 * Lectura y escritura de CSV/TSV sin librerías.
 *
 * Excel copia las celdas separadas por TAB; los archivos .csv usan coma o punto
 * y coma según la región. El separador se detecta en la primera línea.
 */

/** Cuenta los separadores fuera de comillas de la primera fila, aunque ocupe varias líneas. */
const detectDelimiter = (text: string): string => {
  let quoted = false;
  let outside = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') {
      i++;
      continue;
    }
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === "\n") break;
    else if (!quoted) outside += char;
  }
  let best = ",";
  let max = 0;
  for (const d of ["\t", ";", ","]) {
    const n = outside.split(d).length - 1;
    if (n > max) {
      max = n;
      best = d;
    }
  }
  return best;
};

/** Convierte el texto en filas de celdas (respeta comillas y saltos dentro de comillas). */
export function parseDelimited(
  text: string,
  limits: {
    maxRows?: number;
    maxColumns?: number;
    maxCellLength?: number;
  } = {},
): string[][] {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const delimiter = detectDelimiter(clean);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const pushCell = () => {
    if (row.length >= (limits.maxColumns ?? Infinity))
      throw new Error("El archivo tiene demasiadas columnas.");
    row.push(cell.trim());
    cell = "";
  };
  const pushRow = () => {
    if (row.some(Boolean)) {
      if (rows.length >= (limits.maxRows ?? Infinity))
        throw new Error("El archivo supera el máximo de registros permitido.");
      rows.push(row);
    }
    row = [];
  };

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    if (quoted) {
      if (char === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      pushCell();
    } else if (char === "\n") {
      pushCell();
      pushRow();
    } else {
      cell += char;
    }
    if (cell.length > (limits.maxCellLength ?? Infinity))
      throw new Error("Una celda supera el tamaño permitido.");
  }
  if (quoted)
    throw new Error(
      "Hay una celda con comillas sin cerrar. Revisa el archivo.",
    );
  pushCell();
  pushRow();
  return rows;
}

/**
 * Evita la inyección de fórmulas al abrir el CSV en Excel: una celda que
 * empieza con = + - @ se ejecutaría como fórmula. Se antepone una comilla,
 * también tras un separador interno: si Excel parte la celda por él, lo que
 * sigue quedaría al inicio de otra, aunque lo precedan comillas o espacios.
 */
const safeCell = (value: string): string => {
  const inner = value.replace(/([;,\t\r\n])(?=["\s]*[=+\-@])/g, "$1'");
  const text = /^(\s*[=+\-@]|[\t\r\n])/.test(inner) ? `'${inner}` : inner;
  return /[",;\t\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Separa con `;`, como la exportación de la API: es el que Excel es-PE parte bien. */
export function toCsv(rows: string[][]): string {
  return rows
    .map((r) => r.map((c) => safeCell(String(c ?? ""))).join(";"))
    .join("\n");
}

export function downloadCsv(filename: string, rows: string[][]): void {
  // BOM para que Excel respete las tildes.
  const blob = new Blob(["﻿" + toCsv(rows)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revocar de inmediato cancela la descarga en Firefox/Safari.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Minúsculas y sin tildes: "Género" y "genero" son la misma cabecera. */
export const normalizeKey = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
