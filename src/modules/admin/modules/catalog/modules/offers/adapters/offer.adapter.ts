import { dayOf } from "../utils/offer-form";
import type {
  Offer,
  OfferCourseItem,
  OfferSchedule,
} from "../models/offer.model";
import type { OfferDTO } from "../dto/offer.dto";
import dayjs from "dayjs";
import { formatMoment } from "@/shared/utils/viewer-time";
import { OFFER_TYPE_LABEL } from "../constants/offer.constant";

/**
 * Rango de matrícula como lo muestra el diseño:
 * "02/03/2026 – 20/03/2026".
 *
 * ⚠️ CON año: las cohortes se nombran por año (`BIM-2026-1`) y conviven
 * ediciones de distintos años en el mismo listado — un "02/03 – 20/03" no dice
 * de cuál se trata.
 */
const formatRange = (dto: OfferDTO): string => {
  const {
    enrollment_start_date: start,
    enrollment_end_date: end,
    enrollment_starts_at: startsAt,
    enrollment_ends_at: endsAt,
  } = dto;
  if (!start && !end) return "—";
  const fmt = (instant?: string | null, value?: string | null) =>
    value
      ? formatMoment(instant, value, (day) => dayjs(day).format("DD/MM/YYYY"))
      : "—";
  return `${fmt(startsAt, start)} – ${fmt(endsAt, end)}`;
};

export const OfferAdapter = {
  one: (dto: OfferDTO): Offer => {
    const courseItems: OfferCourseItem[] = (dto.course_items ?? []).map(
      (item) => ({
        id: item.id,
        courseId: item.course_id,
        name: item.name,
        teacherId: item.teacher_id,
        teacherName: item.teacher_name ?? null,
        /*
         * ⚠️ La API devuelve `YYYY-MM-DD HH:mm:ss` y el picker está declarado
         * con `dayjs-format-value="YYYY-MM-DD"`. Con la hora pegada el valor no
         * casa con el formato y el campo salía VACÍO al editar: el programa
         * tenía fechas guardadas y la pantalla no las mostraba.
         */
        startDate: dayOf(item.start_date),
        endDate: dayOf(item.end_date),
        meetLink: item.meet_link,
        schedules: (item.schedules ?? []).map(
          (schedule): OfferSchedule => ({
            id: schedule.id,
            dayOfWeek: schedule.day_of_week,
            startTime: schedule.start_time,
            endTime: schedule.end_time,
            startsAt: schedule.starts_at,
            endsAt: schedule.ends_at,
          }),
        ),
      }),
    );

    return {
      id: dto.id,
      name: dto.name,
      prefix: dto.prefix,
      type: dto.type,
      typeLabel: OFFER_TYPE_LABEL[dto.type] ?? dto.type,
      learningPathId: dto.learning_path_id,
      learningPathName: dto.learning_path,
      enrollmentStartDate: dto.enrollment_start_date,
      enrollmentEndDate: dto.enrollment_end_date,
      minStudents: dto.min_students,
      maxStudents: dto.max_students,
      enrolledStudentsCount: dto.enrolled_students_count,
      seats: `${dto.enrolled_students_count}/${dto.max_students}`,
      enrollmentStartsAt: dto.enrollment_starts_at,
      enrollmentEndsAt: dto.enrollment_ends_at,
      enrollmentRange: formatRange(dto),
      price: dto.price,
      priceRaw: dto.price_raw !== null ? Number(dto.price_raw) : null,
      currencyId: dto.currency_id,
      imageUrl: dto.image_url,
      status: dto.status,
      created_at: dto.created_at,
      updated_at: dto.updated_at,
      courseItems,
      phase: dto.phase,
      phaseLabel: dto.phase_label,
    };
  },

  many: (dtos: OfferDTO[]): Offer[] => dtos.map((dto) => OfferAdapter.one(dto)),
};
