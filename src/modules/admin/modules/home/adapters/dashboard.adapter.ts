import type {
  AttentionItemDTO,
  AttentionSummaryDTO,
  ClassTodayDTO,
  QuotaDTO,
  StatsDTO,
} from "../dto/dashboard.dto";
import type {
  AttentionItem,
  AttentionSummary,
  ClassToday,
  Quota,
  Stats,
} from "../models/dashboard.model";

export const statsAdapter = {
  one: (dto: StatsDTO): Stats => {
    return {
      activeStudents: dto.active_students,
      revenue: dto.revenue.current.map((row) => ({
        currency: row.currency,
        symbol: row.symbol,
        name: row.name,
        total: row.total,
        count: row.count,
        formatted: row.formatted,
        percent: row.percent,
        isMain: row.is_main,
      })),
      enrollments: {
        current: dto.enrollments.current,
        previous: dto.enrollments.previous,
        delta: dto.enrollments.delta,
      },
      offers: {
        active: dto.offers.active,
        closingSoon: dto.offers.closing_soon,
      },
      approval: dto.approval,
    };
  },
};

export const attentionAdapter = {
  one: (dto: AttentionItemDTO): AttentionItem => ({
    key: dto.key,
    severity: dto.severity,
    title: dto.title,
    detail: dto.detail,
    count: dto.count,
  }),

  many: (dtos: AttentionItemDTO[]): AttentionItem[] =>
    dtos.map((dto) => attentionAdapter.one(dto)),
};

export const attentionSummaryAdapter = {
  one: (dto: AttentionSummaryDTO): AttentionSummary => ({
    items: attentionAdapter.many(dto.items ?? []),
    total: dto.total,
    criticalCount: dto.critical_count,
  }),
};

export const classTodayAdapter = {
  one: (dto: ClassTodayDTO): ClassToday => ({
    id: dto.id,
    name: dto.name,
    topic: dto.topic,
    course: dto.course,
    offer: dto.offer,
    prefix: dto.prefix,
    teacher: dto.teacher,
    meetLink: dto.meet_link,
    startTime: dto.start_time,
    endTime: dto.end_time,
    state: dto.state,
  }),

  many: (dtos: ClassTodayDTO[]): ClassToday[] =>
    dtos.map((dto) => classTodayAdapter.one(dto)),
};

export const quotaAdapter = {
  one: (dto: QuotaDTO): Quota => ({
    id: dto.id,
    name: dto.name,
    prefix: dto.prefix,
    enrolled: dto.enrolled,
    min: dto.min,
    max: dto.max,
    closesAt: dto.closes_at,
    state: dto.state,
    // Los porcentajes ya vienen calculados por la API.
    percent: dto.percent,
    minPercent: dto.min_percent,
  }),

  many: (dtos: QuotaDTO[]): Quota[] => dtos.map((dto) => quotaAdapter.one(dto)),
};
