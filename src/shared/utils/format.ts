import dayjs from "dayjs";
import "./dayjs-date-only";
import "dayjs/locale/es";
import type { NormalizeUrlOptions } from "../interface/format";
dayjs.locale("es");

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export const formatDate = {
  // 👉 "Jue. 15 de Junio 2025 a las 5:30 PM"
  full(date: string | Date) {
    const d = dayjs(date);
    const dayShort = capitalize(d.format("ddd")); // jue. → Jue.
    const dayNumber = d.format("D");
    const month = capitalize(d.format("MMMM"));
    const year = d.format("YYYY");
    const time = d.format("h:mm A");
    return `${dayShort} ${dayNumber} de ${month} ${year} a las ${time}`;
  },

  // 👉 "Jueves 15 de Junio 2025 a las 5:30 PM"
  fullLongDay(date: string | Date) {
    const d = dayjs(date);
    const dayLong = capitalize(d.format("dddd")); // jueves → Jueves
    const dayNumber = d.format("D");
    const month = capitalize(d.format("MMMM"));
    const year = d.format("YYYY");
    const time = d.format("h:mm A");
    return `${dayLong} ${dayNumber} de ${month} ${year} a las ${time}`;
  },

  // 👉 "15 Junio | 5:30PM"
  short(date: string | Date) {
    const d = dayjs(date);
    const dayNumber = d.format("D");
    const month = capitalize(d.format("MMMM"));
    const time = d.format("h:mm A");
    return `${dayNumber} ${month} | ${time}`;
  },

  // 👉 "Sábado 20 de Noviembre"
  onlyDate(date: string | Date) {
    const d = dayjs(date);
    return capitalize(d.format("dddd D [de] MMMM"));
  },

  // 👉 "5:30 PM"
  onlyTime(date: string | Date) {
    return dayjs(date).format("h:mm A");
  },

  // 👉 "31 Ago, 2024"
  shortWithMonthAbbr(date: string | Date) {
    const d = dayjs(date);
    const day = d.format("D");
    const monthAbbr = capitalize(d.format("MMM")); // ago → Ago
    const year = d.format("YYYY");
    return `${day} ${monthAbbr}, ${year}`;
  },

  // 👉 "25 de agosto a las 3:26 p.m."
  shortDateWithTime(date: string | Date) {
    return dayjs(date)
      .format("D [de] MMMM [a las] h:mm a")
      .replace("am", "a.m")
      .replace("pm", "p.m");
  },

  // 👉 Formato personalizado, con capitalización opcional
  custom(date: string | Date, format: string) {
    const d = dayjs(date);
    let output = d.format(format);

    // Capitalización automática si detecta tokens de día o mes
    // (MMMM, dddd, ddd → capitalizar palabras)
    const needsCapitalize = ["MMMM", "dddd", "ddd"].some((token) =>
      format.includes(token),
    );

    if (needsCapitalize) {
      output = output
        .split(" ")
        .map((word) => capitalize(word))
        .join(" ");
    }

    return output;
  },
};

export const formatNumber = (
  value?: number | string | null,
  options?: Intl.NumberFormatOptions,
): string => {
  if (value === null || value === undefined || value === "") return "";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "";
  const defaultOptions: Intl.NumberFormatOptions =
    num % 1 === 0 ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return num.toLocaleString("en-US", { ...defaultOptions, ...options });
};

export const slugify = (input: string | number | boolean | unknown): string => {
  const text = String(input).trim().toLowerCase();
  return text
    .normalize("NFD") // descompone tildes
    .replace(/[\u0300-\u036f]/g, "") // elimina diacríticos
    .replace(/[^\p{L}\p{N}]+/gu, "-") // reemplaza todo lo que no sea letra o número por guion
    .replace(/-+/g, "-") // unifica múltiples guiones
    .replace(/^-|-$/g, ""); // elimina guion al inicio o final
};

export const normalizeUrl = (
  url: string | null,
  { keepQuery = true, keepHash = true }: NormalizeUrlOptions = {},
): string => {
  if (!url) return "";

  const trimmed = url.trim();

  try {
    const parsed = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`,
    );

    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    const path = parsed.pathname.replace(/\/+$/, "");

    const query = keepQuery ? parsed.search : "";
    const hash = keepHash ? parsed.hash : "";

    return `${host}${path}${query}${hash}`;
  } catch {
    return trimmed
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/+$/, "")
      .replace(!keepQuery ? /[?#].*$/ : /$/, "");
  }
};

/**
 * `19:00:00` → `19:00`. La BD guarda las horas de clase con segundos, pero
 * solo se cargan hora y minutos: mostrar `:00` es ruido.
 */
export const shortTime = (value: string | null | undefined): string =>
  value ? String(value).slice(0, 5) : "";

export interface FormatMoneyOptions {
  /** Símbolo antepuesto; sin él devuelve solo el número. */
  symbol?: string | null;
  decimals?: number;
  locale?: string;
  /** Texto para `null`/`undefined`. Sin definir, se formatea como 0. */
  empty?: string;
}

/**
 * Importe con el símbolo de la moneda y sus decimales: "S/ 1,250.00". Base de los
 * wrappers por módulo. El símbolo y los decimales los entrega la API; jamás se
 * pinta el código ISO (PEN/USD) ni se supone una moneda: sin símbolo, solo el número.
 */
export const formatMoney = (
  amount: number | string | null | undefined,
  {
    symbol,
    decimals = 2,
    locale = "es-PE",
    empty,
  }: FormatMoneyOptions = {},
): string => {
  if ((amount === null || amount === undefined) && empty !== undefined) {
    return empty;
  }
  // Un valor no numérico nunca se pinta como "NaN".
  if (Number.isNaN(Number(amount))) return empty ?? "";
  const number = Number(amount).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol ? `${symbol} ${number}` : number;
};

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;

/**
 * Duración legible en las dos unidades mayores: «45 s», «1 min 25 s»,
 * «2 h 5 min», «1 día 3 h». Las unidades en cero se omiten.
 */
export const formatDuration = (totalSeconds: number): string => {
  const total = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(total / SECONDS_PER_DAY);
  const hours = Math.floor((total % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  const minutes = Math.floor((total % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = total % SECONDS_PER_MINUTE;

  const parts = [
    days ? `${days} ${days === 1 ? "día" : "días"}` : "",
    hours ? `${hours} h` : "",
    minutes ? `${minutes} min` : "",
    seconds || !total ? `${seconds} s` : "",
  ].filter(Boolean);

  return parts.slice(0, 2).join(" ");
};
