/** Textos de ayuda de los campos de imagen: peso legible y formatos aceptados. */

const FORMAT_LABELS: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WEBP",
  "image/svg+xml": "SVG",
};

/** «48 KB» o «2.4 MB». */
export const formatSize = (bytes: number): string =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Formatos de un `accept`, en mayúsculas: «JPG · PNG · WEBP». */
export const formatLabels = (accept: string): string =>
  accept
    .split(",")
    .map((mime) => {
      const type = mime.trim();
      return FORMAT_LABELS[type] ?? type.split("/")[1]?.toUpperCase() ?? type;
    })
    .join(" · ");
