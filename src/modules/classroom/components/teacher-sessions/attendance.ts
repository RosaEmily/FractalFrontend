import { mdiCheck, mdiClockAlertOutline, mdiClose } from "@mdi/js";
import type { RosterStudentDTO } from "../../dto/teacher.dto";
import { clockTime } from "../../utils/format";

export type { PillTone } from "../../utils/teacher-labels";

/**
 * Hora de ingreso del alumno. Sale de `attended_at`, no se deriva de la marca:
 * un ausente no tiene hora y un presente puede haber entrado tarde.
 *
 * En una tardanza se añade el retraso (`19:14 +14′`); los minutos
 * (`late_minutes`) los calcula la API, acá solo se redactan.
 */
export const entryTime = (student: RosterStudentDTO): string => {
  const at = student.attended_at_iso ?? student.attended_at;
  if (!at || student.attended === 0) return "—";

  const time = clockTime(at);

  return student.late_minutes ? `${time} +${student.late_minutes}′` : time;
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
