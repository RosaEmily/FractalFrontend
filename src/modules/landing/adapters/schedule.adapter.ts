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
          start_time: view.startTime ?? "",
          end_time: view.endTime ?? "",
        },
      };
    })
    .sort((a, b) => compareWeekly(a.key, b.key))
    .map(({ schedule }) => schedule);
};
