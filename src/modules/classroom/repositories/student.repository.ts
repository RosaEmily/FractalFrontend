import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";
import type {
  AgendaDTO,
  EnrollmentDTO,
  LearningPathDTO,
  NotificationDTO,
  NotificationsDTO,
  StudentCertificatesDTO,
  StudentCourseDTO,
  StudentCoursesDTO,
  StudentSessionDetailDTO,
} from "../dto/classroom.dto";
import type {
  EnrollmentDetail,
  LearningPath,
  StudentAgenda,
  StudentCertificates,
  StudentCourse,
  StudentCoursesOverview,
  StudentSessionDetail,
} from "../models/classroom.model";
import {
  agendaAdapter,
  enrollmentAdapter,
  learningPathAdapter,
  sessionDetailAdapter,
  studentCertificatesAdapter,
  studentCourseAdapter,
  studentCoursesAdapter,
} from "../adapters/classroom.adapter";
import type { ApiRequestConfig } from "@/shared/helpers/axios/base";
import type {
  StudentTestimonialBodyDTO,
  StudentTestimonialDTO,
} from "../dto/testimonial.dto";
import type { StudentTestimonial } from "../models/testimonial.model";
import { studentTestimonialAdapter } from "../adapters/testimonial.adapter";

/** Filtro de `me/courses?status=`: lo aplica la API. */
export type CourseStatusFilter = "all" | "active" | "closed" | "in_progress";

/**
 * Endpoints del alumno.
 *
 * No extiende `BaseRepository`: no son CRUD sino agregaciones de solo lectura,
 * sin id, paginación ni filtros. Y ninguno recibe el documento del alumno — la
 * API lo deriva del token, así que no hay forma de pedir lo de otro.
 */
class StudentRepository {
  private route = "classroom/me";

  /** Cursos con el resumen global y los conteos de las pestañas. */
  async courses(
    status?: CourseStatusFilter,
  ): Promise<ApiResponse<StudentCoursesOverview | null>> {
    const response = await apiFractal.get<StudentCoursesDTO>(
      `${this.route}/courses`,
      { params: status ? { status } : undefined },
    );
    return {
      ...response,
      data: response.data ? studentCoursesAdapter(response.data) : null,
    };
  }

  /** Líneas de carrera con el avance ya calculado. */
  async learningPaths(): Promise<ApiResponse<LearningPath[]>> {
    const response = await apiFractal.get<LearningPathDTO[]>(
      `${this.route}/learning-paths`,
    );
    return {
      ...response,
      data: (response.data ?? []).map(learningPathAdapter),
    };
  }

  async learningPath(
    offerId: number | string,
  ): Promise<ApiResponse<LearningPath | null>> {
    const response = await apiFractal.get<LearningPathDTO>(
      `${this.route}/learning-paths/${encodeURIComponent(String(offerId))}`,
    );
    return {
      ...response,
      data: response.data ? learningPathAdapter(response.data) : null,
    };
  }

  async enrollment(
    id: number | string,
    config?: ApiRequestConfig,
  ): Promise<ApiResponse<EnrollmentDetail | null>> {
    const response = await apiFractal.get<EnrollmentDTO>(
      `${this.route}/enrollments/${encodeURIComponent(String(id))}`,
      config,
    );
    return {
      ...response,
      data: response.data ? enrollmentAdapter(response.data) : null,
    };
  }

  /** Una clase con las vecinas de su curso. */
  async session(
    id: number | string,
  ): Promise<ApiResponse<StudentSessionDetail | null>> {
    const response = await apiFractal.get<StudentSessionDetailDTO>(
      `${this.route}/sessions/${encodeURIComponent(String(id))}`,
    );
    return {
      ...response,
      data: response.data ? sessionDetailAdapter(response.data) : null,
    };
  }

  async course(
    id: number | string,
  ): Promise<ApiResponse<StudentCourse | null>> {
    const response = await apiFractal.get<StudentCourseDTO>(
      `${this.route}/courses/${encodeURIComponent(String(id))}`,
    );
    return {
      ...response,
      data: response.data ? studentCourseAdapter.one(response.data) : null,
    };
  }

  /** Clases del alumno en un rango, agrupadas por día y por mes. */
  async agenda(params?: {
    from?: string;
    to?: string;
  }): Promise<ApiResponse<StudentAgenda | null>> {
    const response = await apiFractal.get<AgendaDTO>(`${this.route}/agenda`, {
      params,
    });
    return {
      ...response,
      data: response.data ? agendaAdapter(response.data) : null,
    };
  }

  /** Avisos derivados de las tablas; el backend marca cuáles ya se leyeron. */
  async notifications(
    onlyUnread = false,
  ): Promise<ApiResponse<NotificationsDTO | null>> {
    return apiFractal.get<NotificationsDTO>(`${this.route}/notifications`, {
      params: onlyUnread ? { unread: 1 } : undefined,
    });
  }

  /** Sin lista, el backend marca todos los pendientes. */
  async readNotifications(
    items?: NotificationDTO[],
  ): Promise<ApiResponse<unknown>> {
    return apiFractal.post(`${this.route}/notifications/read`, {
      items: items ?? [],
    });
  }

  async certificates(): Promise<ApiResponse<StudentCertificates | null>> {
    const response = await apiFractal.get<StudentCertificatesDTO>(
      `${this.route}/certificates`,
    );
    return {
      ...response,
      data: response.data ? studentCertificatesAdapter(response.data) : null,
    };
  }

  /**
   * Testimonio propio de un curso o línea, o null si todavía no lo dejó.
   * Exactamente uno de los dos ids: el backend rechaza mandar ambos.
   */
  async testimonial(params: {
    enrollmentCourseId?: number;
    enrollmentItemId?: number;
  }): Promise<ApiResponse<StudentTestimonial | null>> {
    const response = await apiFractal.get<StudentTestimonialDTO | null>(
      `${this.route}/testimonials`,
      {
        params: {
          enrollment_course_id: params.enrollmentCourseId,
          enrollment_item_id: params.enrollmentItemId,
        },
      },
    );
    return {
      ...response,
      data: response.data ? studentTestimonialAdapter(response.data) : null,
    };
  }

  /** Crea o edita (upsert) el testimonio propio. */
  async saveTestimonial(
    body: StudentTestimonialBodyDTO,
  ): Promise<ApiResponse<StudentTestimonial | null>> {
    const response = await apiFractal.post<StudentTestimonialDTO>(
      `${this.route}/testimonials`,
      body,
    );
    return {
      ...response,
      data: response.data ? studentTestimonialAdapter(response.data) : null,
    };
  }
}

export default new StudentRepository();
