import { mdiCheck, mdiClockAlertOutline, mdiClose } from "@mdi/js";
import { SESSION_ATTENDANCE_STATE } from "../../services/teacher.service";
import type {
  RosterStudentDTO,
  TeacherSessionDTO,
} from "../../dto/teacher.dto";
import { toDay } from "../../utils/format";

const today = new Date().toISOString().slice(0, 10);

export type PillTone =
  "neutral" | "accent" | "success" | "warning" | "danger" | "info";

/**
 * Hora de ingreso del alumno. Sale de `attended_at`, no se deriva de la marca:
 * un ausente no tiene hora y un presente puede haber entrado tarde.
 *
 * ⚠️ En una tardanza se añade el retraso (`19:14 +14′`): la hora sola no dice
 * cuánto llegó tarde, y ese es el dato que justifica la marca ámbar frente al
 * alumno que reclama.
 */
export const entryTime = (
  student: RosterStudentDTO,
  startTime: string | null | undefined,
): string => {
  if (!student.attended_at || student.attended === 0) return "—";

  const time = student.attended_at.slice(11, 16);
  const start = startTime?.slice(0, 5);

  if (student.attended !== 2 || !start) return time;

  const toMinutes = (v: string) => {
    const [h, m] = v.split(":").map(Number);

    return (h ?? 0) * 60 + (m ?? 0);
  };

  const late = toMinutes(time) - toMinutes(start);

  return late > 0 ? `${time} +${late}′` : time;
};

/**
 * Estado de la clase en la lista lateral.
 *
 * `Hoy` solo aplica a la clase pendiente de hoy: una ya dictada o marcada a
 * medias conserva su estado, que dice más que la fecha.
 */
export const listState = (
  session: TeacherSessionDTO,
): { label: string; tone: PillTone } => {
  const state = SESSION_ATTENDANCE_STATE[session.attendance_state];

  if (
    session.attendance_state === "pending" &&
    toDay(session.session_date) === today
  ) {
    return { label: "Hoy", tone: "danger" };
  }

  return {
    label: state?.label ?? "Pendiente",
    tone: (state?.tone ?? "neutral") as PillTone,
  };
};

export const ATTENDANCE_OPTIONS = [
  { value: 1, label: "Presente", icon: mdiCheck, tone: "success" },
  { value: 2, label: "Tarde", icon: mdiClockAlertOutline, tone: "warning" },
  { value: 0, label: "Ausente", icon: mdiClose, tone: "danger" },
];

export const OPTION_CLASS: Record<string, string> = {
  success: "bg-success-soft text-success-DEFAULT border-success-DEFAULT",
  warning: "bg-amber-soft text-amber-DEFAULT border-amber-DEFAULT",
  danger: "bg-danger-soft text-danger-DEFAULT border-danger-DEFAULT",
};

/*
 * En la barra oscura el color va SÓLIDO: las mismas clases suaves de la tabla
 * no se leerían sobre el fondo `secondary-900`.
 */
export const BULK_CLASS: Record<string, string> = {
  success: "bg-success-DEFAULT",
  warning: "bg-amber-DEFAULT",
  danger: "bg-danger-DEFAULT",
};
