import studentRepository from "../repositories/student.repository";
import type { CourseStatusFilter } from "../repositories/student.repository";
import type { NotificationDTO, NotificationsDTO } from "../dto/classroom.dto";
import type {
  EnrollmentDetail,
  LearningPath,
  StudentAgenda,
  StudentCertificates,
  StudentCourse,
  StudentCoursesOverview,
  StudentSessionDetail,
} from "../models/classroom.model";
import { localizeNotifications } from "../utils/viewer-classroom";
import type { StudentTestimonialBodyDTO } from "../dto/testimonial.dto";
import type { StudentTestimonial } from "../models/testimonial.model";
import type { ApiRequestConfig } from "@/shared/helpers/axios/base";

/**
 * Servicio del alumno.
 *
 * Los agregados académicos (nota proyectada, % de asistencia, avance, resumen
 * global, líneas de carrera, conteos, agrupaciones) los calcula el backend: el
 * front solo los pide y los pinta, sin reducir ni agrupar listas.
 */
class StudentService {
  /** Cursos con resumen global y conteos; `status` filtra en la API. */
  async overview(
    status?: CourseStatusFilter,
  ): Promise<StudentCoursesOverview | null> {
    const response = await studentRepository.courses(status);
    return response.data;
  }

  /** Solo la lista de cursos, sin filtrar. */
  async courses(): Promise<StudentCourse[]> {
    const response = await studentRepository.courses();
    return response.data?.items ?? [];
  }

  async course(id: number | string): Promise<StudentCourse | null> {
    const response = await studentRepository.course(id);
    return response.data;
  }

  async learningPaths(): Promise<LearningPath[]> {
    const response = await studentRepository.learningPaths();
    return response.data ?? [];
  }

  async learningPath(id: number | string): Promise<LearningPath | null> {
    const response = await studentRepository.learningPath(id);
    return response.data;
  }

  async enrollment(id: number | string, config?: ApiRequestConfig): Promise<EnrollmentDetail | null> {
    const response = await studentRepository.enrollment(id, config);
    return response.data;
  }

  async session(id: number | string): Promise<StudentSessionDetail | null> {
    const response = await studentRepository.session(id);
    return response.data;
  }

  async agenda(params?: {
    from?: string;
    to?: string;
  }): Promise<StudentAgenda | null> {
    const response = await studentRepository.agenda(params);
    return response.data;
  }

  async notifications(onlyUnread = false): Promise<NotificationsDTO | null> {
    const response = await studentRepository.notifications(onlyUnread);
    return localizeNotifications(response.data);
  }

  async readNotifications(items?: NotificationDTO[]): Promise<boolean> {
    const response = await studentRepository.readNotifications(items);
    return response.success;
  }

  async certificates(): Promise<StudentCertificates | null> {
    const response = await studentRepository.certificates();
    return response.data;
  }

  async testimonial(params: {
    enrollmentCourseId?: number;
    enrollmentItemId?: number;
  }): Promise<StudentTestimonial | null> {
    const response = await studentRepository.testimonial(params);
    return response.data;
  }

  async saveTestimonial(
    body: StudentTestimonialBodyDTO,
  ): Promise<StudentTestimonial | null> {
    const response = await studentRepository.saveTestimonial(body);
    return response.data;
  }
}

export default new StudentService();
