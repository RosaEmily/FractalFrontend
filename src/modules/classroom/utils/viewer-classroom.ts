import {
  isLimaClock,
  viewerDay,
  viewerSlot,
  viewerTime,
} from "@/shared/utils/viewer-time";
import type { NotificationDTO, NotificationsDTO } from "../dto/classroom.dto";
import type {
  TeacherSearchSessionDTO,
  TeacherSessionDTO,
  TeacherSessionsDTO,
} from "../dto/teacher.dto";
import { WEEKDAY_LABEL } from "../constants/labels";
import { addDays, todayLocal, weekdayKey } from "./format";

/*
 * Respuestas del aula que se pintan sin adapter (docente y avisos), llevadas a la
 * zona del navegador. Con reloj de Lima quedan como las manda la API.
 */

const longDay = (day: string): string =>
  WEEKDAY_LABEL[weekdayKey(day)] ?? "";

export const localizeTeacherSession = (
  session: TeacherSessionDTO,
): TeacherSessionDTO => {
  if (!session.starts_at || isLimaClock(session.starts_at)) return session;

  const slot = viewerSlot(session.starts_at, session.ends_at, {
    date: session.session_date,
    startTime: session.start_time,
    endTime: session.end_time,
  });
  const today = todayLocal();
  const isToday = slot.date === today;
  let label = longDay(slot.date).toUpperCase();
  if (isToday) label = "HOY";
  else if (slot.date === addDays(today, 1)) label = "MAÑANA";

  return {
    ...session,
    // Lo que se envía de vuelta a la API sigue siendo el día de Lima.
    lima_date: session.lima_date ?? session.session_date,
    session_date: slot.date,
    start_time: slot.startTime,
    end_time: slot.endTime,
    is_today: isToday,
    label,
    list_state:
      session.list_state === "closed"
        ? "closed"
        : isToday
          ? "today"
          : "pending",
  };
};

export const localizeSearchSession = (
  session: TeacherSearchSessionDTO,
): TeacherSearchSessionDTO => {
  if (!session.starts_at || isLimaClock(session.starts_at)) return session;

  const slot = viewerSlot(session.starts_at, session.ends_at, {
    date: session.session_date,
    startTime: session.start_time,
    endTime: session.end_time,
  });

  return {
    ...session,
    session_date: slot.date,
    start_time: slot.startTime,
    end_time: slot.endTime,
  };
};

export const localizeTeacherSessions = (
  data: TeacherSessionsDTO | null,
): TeacherSessionsDTO | null => {
  if (!data) return data;
  const summary = data.summary;

  return {
    items: data.items.map(localizeTeacherSession),
    summary: summary && {
      ...summary,
      today: isLimaClock() ? summary.today : todayLocal(),
      next: summary.next && localizeTeacherSession(summary.next),
      upcoming: (summary.upcoming ?? []).map(localizeTeacherSession),
      week_days:
        isLimaClock() || !summary.week_starts_at
          ? summary.week_days
          : [
              ...new Set(
                summary.week_starts_at.map((at) =>
                  longDay(viewerDay(at)).slice(0, 3).toLowerCase(),
                ),
              ),
            ],
    },
  };
};

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** `15 de setiembre`, como redacta la API. */
const spokenDay = (day: string): string => {
  const [, month, date] = day.split("-").map(Number);
  return `${date} de ${MONTHS[(month ?? 1) - 1]}`;
};

const whenText = (notification: NotificationDTO): string => {
  const { starts_at, ends_at, closes_at_utc } = notification;
  const instant = starts_at ?? closes_at_utc ?? "";
  const day = viewerDay(instant);

  if (notification.type === "session_tomorrow") {
    const hours = [viewerTime(starts_at), viewerTime(ends_at)]
      .filter(Boolean)
      .join("–");
    return `${longDay(day)} ${spokenDay(day)}, ${hours}`;
  }
  if (closes_at_utc) return `${spokenDay(day)} a las ${viewerTime(instant)}`;

  return spokenDay(day);
};

export const localizeNotification = (
  notification: NotificationDTO,
): NotificationDTO => {
  const { starts_at, closes_at_utc } = notification;
  const instant = starts_at ?? closes_at_utc;
  if (!instant || isLimaClock(instant)) return notification;

  const day = viewerDay(instant);
  const next = { ...notification, at: day };

  if (notification.body_template) {
    next.body = notification.body_template.replace(
      "{when}",
      whenText(notification),
    );
  }
  // "mañana" lo decide la API con el día de Lima.
  if (day !== addDays(todayLocal(), 1)) {
    next.title = notification.title
      .replace(/^Clase mañana:/, "Próxima clase:")
      .replace(/^La clase de mañana/, "La próxima clase");
  }

  return next;
};

export const localizeNotifications = (
  data: NotificationsDTO | null,
): NotificationsDTO | null =>
  data && { ...data, items: (data.items ?? []).map(localizeNotification) };
