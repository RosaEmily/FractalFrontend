import dayjs from "dayjs";
import "dayjs/locale/es";
import customParseFormat from "dayjs/plugin/customParseFormat";
import utc from "dayjs/plugin/utc";

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.locale("es");

import type { DateArrayInput } from "./type";

/**
 * Formato de dayjs → formato de `dateFormat` de PrimeVue.
 *
 * ⚠️ El `dateFormat` de PrimeVue solo entiende tokens de FECHA (`d`, `m`, `y`);
 * la hora la añade él por su cuenta según `showTime` y `hourFormat`. Si se le
 * cuela un `HH:mm` lo imprime literal y el input queda como
 * `05/09/2026 HH:09 14:03` — el `09` es el mes filtrándose en el hueco de la
 * hora. Por eso la parte horaria se recorta aquí.
 */
export const dayjsToPrime = (format: string = "YYYY-MM-DD") => {
  return format
    .replace(/[HhmsAa:.]+\s*$/g, "")
    .trim()
    .replace(/YYYY/g, "yy")
    // `YY` (año corto) también existe en dayjs; PrimeVue lo escribe `y`.
    .replace(/YY/g, "y")
    .replace(/MM/g, "mm")
    .replace(/DD/g, "dd");
};

export const serializeDate = (
  d: DateArrayInput,
  format: string = "YYYY-MM-DD",
  utcFlag: boolean = false,
): string | (string | null)[] | null => {
  if (d == null) return null;

  const serializeItem = (item: Date | string | null | undefined) => {
    if (!item) return null;

    const parsed = utcFlag ? dayjs(item).utc() : dayjs(item);

    if (!parsed.isValid()) return null;

    return utcFlag ? parsed.toISOString() : parsed.format(format);
  };
  return Array.isArray(d) ? d.map(serializeItem) : serializeItem(d);
};

const UTC_DATETIME = "YYYY-MM-DD HH:mm:ss";

/**
 * Rango de días completos del navegador, expresado en UTC: del inicio del primero
 * al final del último. Va sin `Z` para compararse directo con la columna.
 */
export const serializeDayRange = (dates: (Date | string | null | undefined)[]): (string | null)[] =>
  dates.map((date, index) => {
    if (!date) return null;
    const day = index === 0 ? dayjs(date).startOf("day") : dayjs(date).endOf("day");
    return day.utc().format(UTC_DATETIME);
  });

export const parseDayRange = (values: (string | null)[]): (Date | null)[] =>
  values.map((value) => (value ? dayjs.utc(value).toDate() : null));

export const parseDate = (
  v: string | (string | null)[] | null,
  format: string = "YYYY-MM-DD",
  utcFlag: boolean = false,
): Date | (Date | null)[] | null => {
  if (v == null) return null;

  const parseItem = (item: string | null) => {
    if (!item) return null;

    const parsed = utcFlag ? dayjs.utc(item) : dayjs(item, format, true);

    return parsed.isValid() ? parsed.toDate() : null;
  };

  return Array.isArray(v) ? v.map(parseItem) : parseItem(v);
};
