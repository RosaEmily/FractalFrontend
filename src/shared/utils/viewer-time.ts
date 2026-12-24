import dayjs, { type Dayjs } from "dayjs";

/*
 * Las horas sin zona de la API son de Lima; sus instantes (`…Z`) se muestran acá
 * en la zona del navegador. Sin instante se conserva el valor de Lima.
 *
 * ⚠️ El texto se parsea con `new Date`: las 19:00 de Lima son `T00:00:00Z`, que el
 * plugin `dayjs-date-only` tomaría por una fecha sin hora.
 */

/** Rótulo de los campos donde se escribe o administra la hora. */
export const LIMA_HINT = "hora de Lima";

const LIMA_OFFSET_MINUTES = -300;

const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

type Value = string | null | undefined;

const parse = (instant: Value): Dayjs | null => {
  if (!instant) return null;
  const moment = dayjs(new Date(instant));
  return moment.isValid() ? moment : null;
};

/** `YYYY-MM-DD` del navegador; vacío sin instante. */
export const viewerDay = (instant: Value): string =>
  parse(instant)?.format("YYYY-MM-DD") ?? "";

/** `HH:mm` del navegador; vacío sin instante. */
export const viewerTime = (instant: Value): string =>
  parse(instant)?.format("HH:mm") ?? "";

/** El reloj del navegador coincide con el de Lima en ese momento. */
export const isLimaClock = (instant?: Value): boolean =>
  (parse(instant) ?? dayjs()).utcOffset() === LIMA_OFFSET_MINUTES;

export interface Slot {
  date: string;
  startTime: string | null;
  endTime: string | null;
}

/** Día y horas de una clase para quien mira. */
export const viewerSlot = (
  startsAt: Value,
  endsAt: Value,
  lima: Slot,
): Slot => {
  if (!parse(startsAt)) return lima;

  return {
    date: viewerDay(startsAt),
    startTime: viewerTime(startsAt),
    endTime: viewerTime(endsAt) || lima.endTime,
  };
};

export interface WeeklySlot {
  day: string;
  startTime: string | null;
  endTime: string | null;
}

/** Horario semanal para quien mira: la conversión puede cambiar el día. */
export const viewerWeekly = (
  startsAt: Value,
  endsAt: Value,
  lima: WeeklySlot,
): WeeklySlot => {
  const start = parse(startsAt);
  if (!start) return lima;

  return {
    day: WEEKDAY_KEYS[start.day()]!,
    startTime: start.format("HH:mm"),
    endTime: viewerTime(endsAt) || lima.endTime,
  };
};

/** Orden de lunes a domingo y por hora, para horarios ya convertidos. */
export const compareWeekly = (a: WeeklySlot, b: WeeklySlot): number => {
  const order = (day: string) => (WEEKDAY_KEYS.indexOf(day) + 6) % 7;

  return (
    order(a.day) - order(b.day) ||
    (a.startTime ?? "").localeCompare(b.startTime ?? "")
  );
};

/**
 * Momento límite (cierre de matrícula, publicación): en hora de Lima basta el
 * día; en otra zona se añade la hora, porque el límite cae a media jornada.
 */
export const formatMoment = (
  instant: Value,
  limaValue: Value,
  formatDay: (day: string) => string,
): string => {
  if (!parse(instant)) return formatDay(String(limaValue ?? ""));
  const day = formatDay(viewerDay(instant));

  return isLimaClock(instant) ? day : `${day}, ${viewerTime(instant)}`;
};

/** Zona del navegador en ese momento: `GMT-5`, `GMT+2`. */
export const viewerZoneName = (instant?: Value): string => {
  const date = parse(instant)?.toDate() ?? new Date();

  return (
    new Intl.DateTimeFormat("en-US", { timeZoneName: "shortOffset" })
      .formatToParts(date)
      .find((part) => part.type === "timeZoneName")?.value ?? ""
  );
};
