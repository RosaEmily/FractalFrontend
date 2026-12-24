import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";
import type { MaterialDTO } from "../dto/classroom.dto";
import type {
  EvaluationTypeDTO,
  PassingScoreDTO,
  CourseMeetLinkDTO,
  SessionMeetLinkDTO,
  EvaluationsDTO,
  FinalsDTO,
  GradebookDTO,
  RosterDTO,
  TeacherCoursesDTO,
  TeacherSearchDTO,
  TeacherSessionsDTO,
} from "../dto/teacher.dto";

/** Una evaluación del cuadro. Sin `id` se crea; con `id` se actualiza. */
export interface EvaluationInput {
  id?: number | null;
  name: string;
  evaluation_type_id: number;
  weight: number;
  max_score: number;
}

/** Una celda de la matriz de notas. `score` null borra la calificación. */
export interface GradeInput {
  enrollment_course_id: number;
  course_evaluation_id: number;
  score: number | null;
  feedback?: string | null;
}

/** Marca de asistencia de un alumno en una clase. */
export interface AttendanceInput {
  enrollment_course_id: number;
  /** 0 ausente · 1 presente · 2 tardanza. */
  attended: number;
}

/**
 * Endpoints del docente.
 *
 * Ninguno recibe su documento: la API lo deriva del token y además verifica
 * autoría (que el curso o la sesión sean suyos). Un curso ajeno responde 404.
 */
class TeacherRepository {
  private route = "classroom/teacher";

  /** Cursos con el resumen del docente; `group: "offer"` agrega `groups[]`. */
  async courses(
    group?: "offer",
  ): Promise<ApiResponse<TeacherCoursesDTO | null>> {
    return apiFractal.get<TeacherCoursesDTO>(`${this.route}/courses`, {
      params: group ? { group } : undefined,
    });
  }

  /** Sesiones con rótulos del día y el resumen (hora de Lima en la API). */
  async sessions(
    offerCourseId?: number,
  ): Promise<ApiResponse<TeacherSessionsDTO | null>> {
    return apiFractal.get<TeacherSessionsDTO>(`${this.route}/sessions`, {
      params: offerCourseId ? { offer_course_id: offerCourseId } : undefined,
    });
  }

  /**
   * Buscador del docente, solo sobre sus cursos. `background`: un fallo o un
   * 429 mientras se escribe no debe sacar al usuario de su pantalla.
   */
  async search(query: string): Promise<ApiResponse<TeacherSearchDTO | null>> {
    return apiFractal.get<TeacherSearchDTO>(`${this.route}/search`, {
      params: { q: query },
      background: true,
    });
  }

  async roster(classSessionId: number): Promise<ApiResponse<RosterDTO | null>> {
    return apiFractal.get<RosterDTO>(
      `${this.route}/sessions/${encodeURIComponent(String(classSessionId))}/roster`,
    );
  }

  /**
   * Pasa lista. Es un upsert por (clase, alumno): volver a enviarla corrige la
   * marca en vez de duplicarla, así que se manda la lista completa.
   */
  async saveAttendance(
    classSessionId: number,
    attendances: AttendanceInput[],
  ): Promise<ApiResponse<unknown>> {
    return apiFractal.post(
      `${this.route}/sessions/${encodeURIComponent(String(classSessionId))}/attendance`,
      { attendances },
    );
  }

  /** Cierra la clase (status 0 → 1): recién ahí cuenta para el avance. */
  async closeSession(classSessionId: number): Promise<ApiResponse<unknown>> {
    return apiFractal.post(
      `${this.route}/sessions/${encodeURIComponent(String(classSessionId))}/close`,
      {},
    );
  }

  async evaluations(
    offerCourseId: number,
  ): Promise<ApiResponse<EvaluationsDTO | null>> {
    return apiFractal.get<EvaluationsDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/evaluations`,
    );
  }

  /**
   * Guarda el cuadro completo: lo que no se envía se elimina. Una evaluación
   * con notas no se borra ni cambia de peso — la API lo reporta en `protected`.
   */
  /**
   * Catálogo de tipos para el selector del cuadro.
   *
   * Va por el aula y no por `evaluations/types`, que está bajo
   * `authorize:ADMIN` y responde 403 al docente.
   */
  async evaluationTypes(): Promise<ApiResponse<EvaluationTypeDTO[]>> {
    const response = await apiFractal.get<EvaluationTypeDTO[]>(
      `${this.route}/evaluation-types`,
    );
    return { ...response, data: response.data ?? [] };
  }

  /**
   * Upsert del cuadro completo. Responde con el cuadro ya guardado y sus
   * totales recalculados, igual que `evaluations()`: no hace falta releer.
   */
  async saveEvaluations(
    offerCourseId: number,
    evaluations: EvaluationInput[],
  ): Promise<ApiResponse<EvaluationsDTO | null>> {
    return apiFractal.post<EvaluationsDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/evaluations`,
      { evaluations },
    );
  }

  async gradebook(
    offerCourseId: number,
  ): Promise<ApiResponse<GradebookDTO | null>> {
    return apiFractal.get<GradebookDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/gradebook`,
    );
  }

  /** Toda la matriz en una llamada. Upsert: volver a guardar corrige. */
  /**
   * Guarda las notas y responde con el gradebook recalculado (acumulados y
   * peso evaluado incluidos), así que no hace falta releerlo.
   */
  async saveGrades(
    offerCourseId: number,
    grades: GradeInput[],
  ): Promise<ApiResponse<GradebookDTO | null>> {
    return apiFractal.post<GradebookDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/gradebook`,
      { grades },
    );
  }

  /** `null` devuelve el curso a la nota aprobatoria que define el catálogo. */
  async setPassingScore(
    offerCourseId: number,
    passingScore: number | null,
  ): Promise<ApiResponse<PassingScoreDTO | null>> {
    return apiFractal.patch<PassingScoreDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/passing-score`,
      { passing_score: passingScore },
    );
  }

  // ─── Enlace de videollamada ─────────────────────────────────────────────

  /** Un enlace para todo el curso: se aplica también a sus clases pendientes. */
  async setCourseMeetLink(
    offerCourseId: number,
    meetLink: string | null,
  ): Promise<ApiResponse<CourseMeetLinkDTO | null>> {
    return apiFractal.patch<CourseMeetLinkDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/meet-link`,
      { meet_link: meetLink },
    );
  }

  /** Uno por clase: solo esa sesión (y solo si no está dictada). */
  async setSessionMeetLink(
    classSessionId: number,
    meetLink: string | null,
  ): Promise<ApiResponse<SessionMeetLinkDTO | null>> {
    return apiFractal.patch<SessionMeetLinkDTO>(
      `${this.route}/sessions/${encodeURIComponent(String(classSessionId))}/meet-link`,
      { meet_link: meetLink },
    );
  }

  // ─── Material de clase ──────────────────────────────────────────────────

  async materials(classSessionId: number): Promise<ApiResponse<MaterialDTO[]>> {
    const response = await apiFractal.get<MaterialDTO[]>(
      `${this.route}/sessions/${encodeURIComponent(String(classSessionId))}/materials`,
    );
    return { ...response, data: response.data ?? [] };
  }

  /**
   * Sube un archivo. Va como FormData, así que hay que pisar el
   * `Content-Type: application/json` que fija el cliente axios.
   */
  async uploadMaterial(
    classSessionId: number,
    file: File,
    options?: { name?: string; visibleFrom?: string | null },
  ): Promise<ApiResponse<unknown>> {
    const form = new FormData();
    form.append("file", file);
    if (options?.name) form.append("name", options.name);
    if (options?.visibleFrom) form.append("visible_from", options.visibleFrom);

    return apiFractal.post(
      `${this.route}/sessions/${encodeURIComponent(String(classSessionId))}/materials`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  }

  async deleteMaterial(materialId: number): Promise<ApiResponse<unknown>> {
    return apiFractal.delete(`${this.route}/materials/${encodeURIComponent(String(materialId))}`);
  }

  async finals(offerCourseId: number): Promise<ApiResponse<FinalsDTO | null>> {
    return apiFractal.get<FinalsDTO>(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/finals`,
    );
  }

  /**
   * Cierra el acta. El backend calcula la nota final y decide la aprobación:
   * no se le manda ninguna nota desde acá.
   */
  async closeActa(offerCourseId: number): Promise<ApiResponse<unknown>> {
    return apiFractal.post(
      `${this.route}/courses/${encodeURIComponent(String(offerCourseId))}/finals/close`,
      {},
    );
  }
}

export default new TeacherRepository();
