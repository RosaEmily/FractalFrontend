import dayjs, { type Dayjs } from "dayjs";

/*
 * Las horas sin zona de la API son de Lima; sus instantes (`…Z`) se muestran acá
 * en la zona del navegador. Sin instante se conserva el valor de Lima.
 *
 * ⚠️ El texto se parsea con `new Date`: las 19:00 de Lima son `T00:00:00Z`, que el
 * plugin `dayjs-date-only` tomaría por una fecha sin hora.
 */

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

/*
 * Panel: la API guarda y valida en hora de Lima (UTC-5, sin horario de verano);
 * los formularios muestran y reciben la hora de quien mira. Con reloj de Lima
 * ambas conversiones dejan los valores iguales.
 */

export interface Wall {
  date: string;
  /** `HH:mm:ss` */
  time: string;
}

export interface WeeklyWall {
  day: string;
  time: string;
}

const clock = (time: string): string => (time.length === 5 ? `${time}:00` : time);

export const limaToViewer = (date: string, time: string): Wall => {
  const moment = parse(`${date}T${clock(time)}-05:00`);

  return moment
    ? { date: moment.format("YYYY-MM-DD"), time: moment.format("HH:mm:ss") }
    : { date, time };
};

export const viewerToLima = (date: string, time: string): Wall => {
  const local = parse(`${date}T${clock(time)}`);
  if (!local) return { date, time };
  const lima = new Date(local.valueOf() + LIMA_OFFSET_MINUTES * 60_000).toISOString();

  return { date: lima.slice(0, 10), time: lima.slice(11, 19) };
};

/** Próxima fecha con ese día: la diferencia horaria de quien mira es la vigente. */
const dateOfWeekday = (day: string): string => {
  const index = WEEKDAY_KEYS.indexOf(day);
  if (index < 0) return "";

  return dayjs()
    .add((index - dayjs().day() + 7) % 7, "day")
    .format("YYYY-MM-DD");
};

const weekly = (
  day: string,
  time: string,
  convert: (date: string, time: string) => Wall,
): WeeklyWall => {
  const date = dateOfWeekday(day);
  if (!date || !time) return { day, time };
  const wall = convert(date, time);

  return { day: WEEKDAY_KEYS[dayjs(wall.date, "YYYY-MM-DD").day()]!, time: wall.time };
};

export const weeklyFromLima = (day: string, time: string): WeeklyWall =>
  weekly(day, time, limaToViewer);

export const weeklyToLima = (day: string, time: string): WeeklyWall =>
  weekly(day, time, viewerToLima);

/** Horario semanal de Lima como lo ve el navegador: día y `HH:mm`. */
export const viewerSchedule = (schedule: {
  dayOfWeek: string;
  startTime: string | null;
  endTime: string | null;
}): { day: string; startTime: string; endTime: string } => {
  const start = weeklyFromLima(schedule.dayOfWeek, schedule.startTime ?? "");
  const end = weeklyFromLima(schedule.dayOfWeek, schedule.endTime ?? "");

  return {
    day: start.day,
    startTime: start.time.slice(0, 5),
    endTime: end.time.slice(0, 5),
  };
};
