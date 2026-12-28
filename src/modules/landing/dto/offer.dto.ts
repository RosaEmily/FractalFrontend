import type { DataPaginationMeta } from "@/shared/interface/api-response";

export interface OfferScheduleDTO {
  day: string;
  start_time: string;
  end_time: string;
  /** Instantes UTC de la próxima clase de ese horario. */
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface OfferCourseDTO {
  name: string;
  description: string;
  image_url: string;
  tags: string[];
  teacher: string;
  /** Datos del docente que guarda `teachers`; null si el curso no lo tiene. */
  teacher_detail: {
    public_id: string;
    first_name: string | null;
    last_name: string | null;
    social_networks: { linkedin?: string | null; other?: string | null; instagram?: string | null } | null;
    cv: string | null;
    specialty: string | null;
    experience_years: number | null;
    description: string | null;
    academic_degree_name: string | null;
    photo_url: string | null;
  } | null;
  start_date: string;
  end_date: string;
  schedules: OfferScheduleDTO[];
}

export interface OfferDTO {
  id: number;
  name: string;
  prefix: string;
  type: string;
  image_url: string;
  enrollment_start_date: string;
  enrollment_end_date: string;
  min_students: number;
  max_students: number;
  enrolled_students_count: number;
  duration_days: number;
  duration_months: number | null;
  /** Para MOSTRAR ("1 mes y 3 semanas"); `duration_months` es para ordenar. */
  duration_label: string | null;
  /** Formateado por la API (`"$ 199.99"`). Solo para MOSTRAR. */
  price: string;
  /** Valor crudo (`"199.99"`). Es el que se usa para calcular. */
  price_raw: string | null;
  currency_id: number | null;
  courses: OfferCourseDTO[];
  /** Cupo agotado; `max_students = 0` (sin límite) nunca lo está. */
  is_sold_out: boolean;
  enrollment_open: boolean;
  /** Vacantes restantes; null si no hay tope. */
  available_slots: number | null;
  /** Estado calculado por el servidor (America/Lima). */
  status: "open" | "upcoming" | "ongoing" | "ended";
  status_label: string;
  /** Solo en el detalle y solo en líneas de carrera; la API anterior no lo manda. */
  learning_path?: { description: string | null; image_url: string | null } | null;
}

export type OfferListDTO = DataPaginationMeta<OfferDTO>;
