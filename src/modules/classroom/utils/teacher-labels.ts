import type { TeacherPendingDTO, TeacherSessionDTO } from "../dto/teacher.dto";
import { formatDate } from "./format";

export type PillTone =
  "neutral" | "accent" | "success" | "warning" | "danger" | "info";

/**
 * Rótulo y tono de una clase en las listas del docente.
 *
 * El estado (`closed | today | pending`) lo decide la API con la fecha de Lima;
 * acá solo se le pone texto y color.
 */
const LIST_STATE: Record<
  TeacherSessionDTO["list_state"],
  { label: string; tone: PillTone }
> = {
  closed: { label: "Dictada", tone: "success" },
  today: { label: "Hoy", tone: "danger" },
  pending: { label: "Pendiente", tone: "neutral" },
};

export const sessionListState = (
  session: Pick<TeacherSessionDTO, "list_state">,
): { label: string; tone: PillTone } => LIST_STATE[session.list_state];

/** Un pendiente listo para pintar: texto, tono y destino. */
export interface TeacherPendingItem {
  label: string;
  /** Segunda línea: POR QUÉ es un pendiente. Sin ella el aviso no acciona. */
  detail: string;
  tone: string;
  to: string;
  course?: number;
}

/**
 * Texto de cada tipo de pendiente que decide la API. Solo redacción: qué es
 * pendiente y para qué curso ya viene resuelto.
 */
export const describePending = (
  item: TeacherPendingDTO,
): TeacherPendingItem => {
  const course = item.course_name ?? "El curso";
  const base = { tone: item.tone, to: item.to, course: item.course };

  switch (item.type) {
    case "grades_missing":
      return {
        ...base,
        label: "Notas por registrar",
        detail: `${course} tiene ${item.value} ${item.value === 1 ? "nota sin registrar" : "notas sin registrar"}`,
      };
    case "weights_off":
      return {
        ...base,
        label: `Los pesos de ${course} suman ${item.value}%`,
        detail: "Corrige el cuadro para poder cerrar el acta",
      };
    case "acta_open":
      return {
        ...base,
        label: `Acta de ${course} sin cerrar`,
        detail: `El curso terminó el ${formatDate(item.date, true)}`,
      };
    case "session_unmarked":
      return {
        ...base,
        label: `${item.name ?? "Una sesión"} sin marcar`,
        detail: `Se dictó el ${formatDate(item.date)} y sigue como pendiente`,
      };
    default:
      return {
        ...base,
        label: `${course} no tiene clases generadas`,
        detail: "Las genera coordinación académica desde el horario",
      };
  }
};

/** "mié, jue y sáb" a partir de los días que entrega la API. */
export const joinWeekDays = (days: string[]): string => {
  if (days.length < 2) return days[0] ?? "";

  return `${days.slice(0, -1).join(", ")} y ${days[days.length - 1]}`;
};
