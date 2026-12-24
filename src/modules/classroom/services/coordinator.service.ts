import apiFractal from "@/shared/helpers/axios/api-fractal";
import type {
  AttentionItemDTO,
  IssueCertificatesBodyDTO,
  IssueCertificatesResultDTO,
  PendingCertificatesDTO,
  ClassTodayDTO,
  ProgramDTO,
  QuotaDTO,
  StatsDTO,
  TeacherLoadDTO,
} from "../dto/coordinator.dto";
import type { NotificationDTO, NotificationsDTO } from "../dto/classroom.dto";
import { localizeNotifications } from "../utils/viewer-classroom";

/**
 * Coordinación académica.
 *
 * No tiene endpoints propios: su panel es exactamente lo que ya devuelven
 * `dashboard` y `reports`, que agregan sobre todas las cohortes. Duplicarlos en
 * `Classroom` habría sido mantener dos veces las mismas consultas.
 */
class CoordinatorService {
  async stats(): Promise<StatsDTO | null> {
    const response = await apiFractal.get<StatsDTO>("dashboard/stats");
    return response.data;
  }

  /** `scope` (cohorts | programs | reports | academic) limita los avisos a los de esa pantalla. */
  async attention(scope?: string): Promise<AttentionItemDTO[]> {
    const response = await apiFractal.get<AttentionItemDTO[]>(
      "dashboard/attention",
      { params: scope ? { scope } : undefined },
    );
    return response.data ?? [];
  }

  /** Carga por docente: cursos, alumnos, clases de la semana y asistencia. */
  async teachersLoad(): Promise<TeacherLoadDTO[]> {
    const response = await apiFractal.get<TeacherLoadDTO[]>(
      "dashboard/teachers-load",
    );
    return response.data ?? [];
  }

  /** Ofertas vigentes con sus cursos, docente, horario, clases y pesos. */
  async programs(): Promise<ProgramDTO[]> {
    const response = await apiFractal.get<ProgramDTO[]>("dashboard/programs");
    return response.data ?? [];
  }

  async quotas(): Promise<QuotaDTO[]> {
    const response = await apiFractal.get<QuotaDTO[]>("dashboard/quotas");
    return response.data ?? [];
  }

  /**
   * Avisos de coordinación. Viven en `dashboard` por el mismo motivo que el
   * resto de su panel: COORDINATOR no tiene endpoints propios en Classroom.
   */
  async notifications(onlyUnread = false): Promise<NotificationsDTO | null> {
    const response = await apiFractal.get<NotificationsDTO>(
      "dashboard/notifications",
      { params: onlyUnread ? { unread: 1 } : undefined },
    );
    return localizeNotifications(response.data);
  }

  async readNotifications(items?: NotificationDTO[]): Promise<boolean> {
    const response = await apiFractal.post("dashboard/notifications/read", {
      items: items ?? [],
    });
    return response.success;
  }

  /** Alumnos aprobados sin certificado, por cohorte y curso, y las plantillas activas. */
  async pendingCertificates(): Promise<PendingCertificatesDTO | null> {
    const response = await apiFractal.get<PendingCertificatesDTO>(
      "certification/issuance/pending",
    );
    return response.data;
  }

  /**
   * Emite el lote. Responde 200 aunque omita alumnos (ya certificados o sin
   * nota aprobatoria): hay que leer `skipped`.
   */
  async issueCertificates(
    body: IssueCertificatesBodyDTO,
  ): Promise<IssueCertificatesResultDTO | null> {
    const response = await apiFractal.post<IssueCertificatesResultDTO>(
      "certification/issuance/bulk-issue",
      body,
    );
    return response.data;
  }

  async classesToday(date?: string): Promise<ClassTodayDTO[]> {
    const response = await apiFractal.get<ClassTodayDTO[]>(
      "dashboard/classes-today",
      { params: date ? { date } : undefined },
    );
    return response.data ?? [];
  }
}

export default new CoordinatorService();

/**
 * Destino de cada aviso del panel.
 *
 * Un `key` nuevo en la API que no esté acá se muestra sin enlace, no rompe la
 * pantalla — es el mismo criterio del dashboard del admin.
 */
export const ATTENTION_ROUTES: Record<string, string> = {
  offers_below_minimum: "classroom-coordinator-cohorts",
  offers_over_maximum: "classroom-coordinator-cohorts",
  offers_without_sessions: "classroom-coordinator-programs",
  evaluation_weights: "classroom-coordinator-programs",
  certificates_pending: "classroom-coordinator-certificates",
  pending_payments: "classroom-coordinator-reports",
};

/** Tono del aviso según su gravedad. */
export const SEVERITY_TONE: Record<string, string> = {
  critical: "danger",
  warning: "warning",
  info: "info",
};

/** Estado del cupo de una cohorte. */
export const QUOTA_STATE: Record<string, { label: string; tone: string }> = {
  over_max: { label: "Sobre el cupo", tone: "danger" },
  below_min: { label: "Bajo el mínimo", tone: "warning" },
  ok: { label: "En rango", tone: "success" },
};
