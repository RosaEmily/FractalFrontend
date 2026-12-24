import type { Session } from "../models/classroom.model";
import { minutesOf } from "./format";

export interface PositionedSession {
  session: Session;
  /** Columna dentro de su grupo de clases que se pisan (0 = primera). */
  column: number;
  /** Cuántas columnas tiene ese grupo: el ancho se reparte entre ellas. */
  columns: number;
}

/** Duración mínima para que un bloque sea legible y se pueda tocar. */
export const MIN_DURATION = 30;

/** Minuto de fin en su día; al cruzar la medianoche se corta en las 24:00. */
export const endMinutes = (session: Session): number => {
  const start = minutesOf(session.startTime);
  const end = minutesOf(session.endTime ?? session.startTime);

  return end < start ? 24 * 60 : end;
};

const endOf = (session: Session) =>
  Math.max(endMinutes(session), minutesOf(session.startTime) + MIN_DURATION);

/**
 * Reparte las clases de un día en columnas cuando se pisan (como Google
 * Calendar): cada grupo de clases solapadas comparte el ancho en partes iguales.
 * Las clases sin hora no se pueden ubicar y se omiten (siguen en la lista).
 */
export const layoutDay = (sessions: Session[]): PositionedSession[] => {
  const timed = sessions
    .filter((session) => session.startTime)
    .sort(
      (a, b) =>
        minutesOf(a.startTime) - minutesOf(b.startTime) || endOf(b) - endOf(a),
    );

  const result: PositionedSession[] = [];
  let group: PositionedSession[] = [];
  let groupEnd = 0;
  const columnEnds: number[] = [];

  const closeGroup = () => {
    group.forEach((item) => (item.columns = columnEnds.length));
    group = [];
    columnEnds.length = 0;
  };

  for (const session of timed) {
    const start = minutesOf(session.startTime);

    if (group.length && start >= groupEnd) closeGroup();

    let column = columnEnds.findIndex((end) => end <= start);
    if (column === -1) column = columnEnds.length;
    columnEnds[column] = endOf(session);

    const item: PositionedSession = { session, column, columns: 1 };
    group.push(item);
    result.push(item);
    groupEnd = Math.max(groupEnd, endOf(session));
  }
  closeGroup();

  return result;
};
