import {
  compareWeekly,
  isLimaClock,
  viewerWeekly,
} from "@/shared/utils/viewer-time";

interface PublicSchedule {
  day: string;
  start_time: string;
  end_time: string;
  starts_at?: string | null;
  ends_at?: string | null;
  /** Días que la clase se corre respecto de Lima al verla en otra zona. */
  day_shift?: number;
}

const DAY_NAMES: Record<string, string> = {
  monday: "Lunes",
  tuesday: "Martes",
  wednesday: "Miércoles",
  thursday: "Jueves",
  friday: "Viernes",
  saturday: "Sábado",
  sunday: "Domingo",
};

const WEEK = Object.values(DAY_NAMES);

/** -1, 0 o 1: de un día de la semana al que ve el visitante. */
const dayShift = (lima: string, viewer = lima): number =>
  ((WEEK.indexOf(viewer) - WEEK.indexOf(lima) + 10) % 7) - 3;

/** Horario público en la zona del visitante; la conversión puede cambiar el día. */
export const localizeSchedules = <T extends PublicSchedule>(
  schedules: T[],
): T[] => {
  if (schedules.every((s) => !s.starts_at || isLimaClock(s.starts_at))) {
    return schedules;
  }

  return schedules
    .map((schedule) => {
      const view = viewerWeekly(schedule.starts_at, schedule.ends_at, {
        day: "",
        startTime: schedule.start_time,
        endTime: schedule.end_time,
      });

      return {
        key: {
          day: view.day,
          startTime: view.startTime,
          endTime: view.endTime,
        },
        schedule: {
          ...schedule,
          day: DAY_NAMES[view.day] ?? schedule.day,
          day_shift: dayShift(schedule.day, DAY_NAMES[view.day]),
          start_time: view.startTime ?? "",
          end_time: view.endTime ?? "",
        },
      };
    })
    .sort((a, b) => compareWeekly(a.key, b.key))
    .map(({ schedule }) => schedule);
};
