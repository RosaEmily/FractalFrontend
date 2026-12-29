/**
 * "Cuándo son las clases": cálculo de frase, fechas y rejilla. Los horarios llegan
 * ya en la zona del visitante; `day_shift` dice cuántos días se corrió la clase
 * respecto de Lima, que es donde valen `start_date` y `end_date`.
 */
import type { OfferCourse } from "../../../../models/offer.model";
import { clockTime } from "../detail-format";

export type Schedule = OfferCourse["schedules"][number];

export const WEEK = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const INITIALS = "LMXJVSD";
export const DAY = 864e5;

export const minutes = (time: string | null | undefined): number | null => {
  const match = /^(\d\d?):(\d\d)/.exec(time ?? "");
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

/** En minutos; el fin antes que el inicio es una clase que cruza la medianoche. */
export const length = (s: Schedule): number => {
  const from = minutes(s.start_time);
  const to = minutes(s.end_time);
  return from === null || to === null ? 0 : (to - from + 1440) % 1440;
};

/** Fecha sin hora (UTC) de `Y-m-d` o `Y-m-d H:i:s`. */
export const parseDate = (value: string | null | undefined): number | null => {
  const match = /^(\d{4})-(\d\d)-(\d\d)/.exec(value ?? "");
  return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};

export const weekday = (date: number): number => (new Date(date).getUTCDay() + 6) % 7;

export const format = (date: number, options: Intl.DateTimeFormatOptions): string =>
  new Date(date).toLocaleDateString("es-PE", { timeZone: "UTC", ...options });

export const many = (n: number, one: string, more: string): string =>
  `${n.toLocaleString("es-PE", { maximumFractionDigits: 1 })} ${n === 1 ? one : more}`;

export const duration = (total: number): string => {
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (!hours) return many(rest, "minuto", "minutos");
  return !rest || rest === 30 ? many(total / 60, "hora", "horas") : `${hours} h ${rest} min`;
};

const join = (list: string[]): string =>
  list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} y ${list[list.length - 1]}`;

export const sortSchedules = (schedules: Schedule[] | undefined): Schedule[] =>
  (schedules ?? [])
    .filter((s) => WEEK.includes(s.day))
    .sort((a, b) => WEEK.indexOf(a.day) - WEEK.indexOf(b.day) || (minutes(a.start_time) ?? 1440) - (minutes(b.start_time) ?? 1440));

const turn = (s: Schedule): string => {
  const from = minutes(s.start_time);
  if (from === null) return "";
  return from < 720 ? "por la mañana" : from < 1080 ? "por la tarde" : "por la noche";
};

/** "Martes por la noche y sábado por la mañana". Tres o más días seguidos se leen como rango. */
export function phrase(list: Schedule[]): string {
  const turns = new Map<string, Set<number>>();
  list.forEach((s) => turns.set(turn(s), (turns.get(turn(s)) ?? new Set<number>()).add(WEEK.indexOf(s.day))));
  /* Los turnos con los mismos días se dicen juntos. */
  const same = new Map<string, string[]>();
  turns.forEach((set, label) => {
    const n = [...set].sort((a, b) => a - b);
    const name = (i: number) => WEEK[i]!.toLowerCase();
    const range = n.length > 2 && n[n.length - 1]! - n[0]! === n.length - 1;
    const days = range ? `${name(n[0]!)} a ${name(n[n.length - 1]!)}` : join(n.map(name));
    same.set(days, [...(same.get(days) ?? []), label]);
  });
  const said = [...same].map(([days, labels]) => `${days} ${join(labels.filter(Boolean))}`.trim());
  const text = said.length > 1 && said.some((p) => p.includes(" y "))
    ? `${said.slice(0, -1).join(", ")}, y ${said[said.length - 1]}`
    : join(said);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface Classes {
  /** Clases por fecha del visitante. */
  days: Map<number, number>;
  first: number | null;
  last: number | null;
  total: number;
}

/** Fechas con clase dentro del periodo, ya corridas a la zona del visitante. */
export function classDates(list: Schedule[], from: number | null, to: number | null): Classes {
  const days = new Map<number, number>();
  let total = 0;
  if (from !== null && list.length) {
    /* Sin fecha de fin basta con cubrir el primer mes. */
    const stop = to ?? from + 45 * DAY;
    for (let date = from, i = 0; date <= stop && i < 1100; date += DAY, i++) {
      list.forEach((s) => {
        if (WEEK.indexOf(s.day) !== (weekday(date) + (s.day_shift ?? 0) + 7) % 7) return;
        const own = date + (s.day_shift ?? 0) * DAY;
        days.set(own, (days.get(own) ?? 0) + 1);
        total++;
      });
    }
  }
  const dates = [...days.keys()];
  const first = dates.length ? Math.min(...dates) : null;
  const last = dates.length && to !== null ? Math.max(...dates) : null;
  return { days, first, last, total: to === null ? 0 : total };
}

export const timeLabel = (s: Schedule): string => {
  if (minutes(s.start_time) === null) return "Hora por confirmar";
  return length(s)
    ? `${clockTime(s.start_time)} – ${clockTime(s.end_time)}`
    : `Desde las ${clockTime(s.start_time)}`;
};
