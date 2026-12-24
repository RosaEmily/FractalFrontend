/** Monto cobrado en una moneda concreta. */
export interface RevenueDTO {
  currency: string;
  /** Símbolo y decimales vienen de la tabla `currencies`. */
  symbol: string;
  /** Nombre de la moneda ("Sol peruano"), de `currencies`. */
  name: string | null;
  decimals: number;
  total: number;
  count: number;
  /** Monto ya formateado por la API ("S/ 4,300.00"). */
  formatted: string;
  /** La API ordena las monedas por cobros; la primera es la principal. */
  is_main: boolean;
  /** Variación vs. el mes previo ya calculada; null sin base de comparación. */
  percent: number | null;
}

export interface RevenueDeltaDTO {
  currency: string;
  symbol: string;
  /** null cuando no hay mes previo con el que comparar. */
  percent: number | null;
}

export interface StatsDTO {
  /** Alumnos distintos con matrícula pagada y vigente. */
  active_students: number;
  revenue: {
    current: RevenueDTO[];
    previous: RevenueDTO[];
    delta: RevenueDeltaDTO[];
  };
  enrollments: {
    current: number;
    previous: number;
    /** Diferencia absoluta contra el mes previo, ya calculada. */
    delta: number;
  };
  offers: {
    active: number;
    closing_soon: number;
  };
  approval: {
    total: number;
    approved: number;
    /** null cuando todavía no hay notas finales cargadas. */
    rate: number | null;
  };
}

export type AttentionSeverityDTO = "critical" | "warning" | "info";

export interface AttentionItemDTO {
  key: string;
  severity: AttentionSeverityDTO;
  title: string;
  detail: string;
  count: number;
}

/** Respuesta de `dashboard/attention?meta=1`. */
export interface AttentionSummaryDTO {
  items: AttentionItemDTO[];
  total: number;
  critical_count: number;
}

export type ClassSessionStateDTO = "done" | "in_progress" | "upcoming";

export interface ClassTodayDTO {
  id: number;
  name: string | null;
  topic: string | null;
  course: string;
  offer: string;
  prefix: string | null;
  teacher: string | null;
  meet_link: string | null;
  start_time: string | null;
  end_time: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  state: ClassSessionStateDTO;
}

export type QuotaStateDTO = "ok" | "below_min" | "over_max";

export interface QuotaDTO {
  id: number;
  name: string;
  prefix: string | null;
  enrolled: number;
  min: number;
  max: number;
  closes_at: string | null;
  closes_at_utc?: string | null;
  state: QuotaStateDTO;
  /** % de ocupación sobre el máximo (tope 100), ya calculado. */
  percent: number;
  /** Posición de la marca del mínimo dentro de la barra, ya calculada. */
  min_percent: number;
}
