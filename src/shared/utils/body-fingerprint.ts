/**
 * Huella del cuerpo de una petición, para reconocer la misma escritura enviada
 * dos veces (doble clic). Los archivos cuentan por nombre, tamaño y fecha.
 */
export const bodyFingerprint = (data: unknown): string => {
  if (data === undefined || data === null) return "";

  if (typeof FormData !== "undefined" && data instanceof FormData) {
    return Array.from(data.entries())
      .map(([name, value]) =>
        value instanceof File
          ? `${name}=file:${value.name}:${value.size}:${value.lastModified}`
          : `${name}=${String(value)}`,
      )
      .join("&");
  }

  if (data instanceof URLSearchParams) return data.toString();

  try {
    return JSON.stringify(data) ?? "";
  } catch {
    return String(data);
  }
};
