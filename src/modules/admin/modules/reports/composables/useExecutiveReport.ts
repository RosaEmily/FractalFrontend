import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import dayjs from "dayjs";
import reportService from "../services/report.service";
import { useReport } from "./useReport";
import type { ExecutiveReportDTO } from "../dto/management.dto";
import { exportCsv } from "../utils/export-csv";

export const useExecutiveReport = () => {
  const { data, loading, initializing, refreshing, apply } =
    useReport<ExecutiveReportDTO>((filters) => reportService.executive(filters));

  const report = computed(() => data.value);
  const currencies = computed(() => report.value?.currencies ?? []);
  const rows = computed(() => (report.value ? [...report.value.rows, report.value.total] : []));

  const cutoffText = computed(() =>
    report.value ? dayjs(report.value.cutoff).format("DD/MM/YYYY") : "",
  );
  const generatedText = computed(() =>
    report.value
      ? dayjs(report.value.generated_at).locale("es").format("D [de] MMMM [de] YYYY [a las] h:mm a")
      : "",
  );

  const COMPARE = "vs. mismo tramo del año anterior";

  const totalCards = computed(() => {
    const r = report.value;
    if (!r) return [];
    const [main, ...others] = r.kpis.collected;
    const overdue = r.kpis.overdue.filter((row) => row.count > 0);
    const [overMain, ...overOthers] = overdue;

    return [
      {
        label: "Cobrado en el año",
        value: main?.formatted ?? "—",
        valueLabel: others.length ? main?.name : null,
        change: { percent: main?.change_percent ?? null, suffix: COMPARE },
        extra: others.map((row) => ({
          label: row.name,
          text: row.formatted,
          percent: row.change_percent,
        })),
        tone: "success" as const,
      },
      {
        label: "Matrículas vigentes",
        value: r.kpis.enrollments.current,
        change: { percent: r.kpis.enrollments.change_percent, suffix: COMPARE },
      },
      {
        label: "Cohortes bajo el mínimo",
        value: r.kpis.cohorts_below_min,
        hint: "con matrícula abierta al corte",
        tone: r.kpis.cohorts_below_min > 0 ? ("warning" as const) : ("default" as const),
      },
      {
        label: "Cobranza con más de 30 días",
        value: overMain?.formatted ?? "Sin deuda",
        valueLabel: overOthers.length ? overMain?.name : null,
        hint: overMain ? `${overMain.count} ${overMain.count === 1 ? "matrícula" : "matrículas"}` : "al día",
        extra: overOthers.map((row) => ({ label: row.name, text: row.formatted })),
        tone: overMain ? ("danger" as const) : ("default" as const),
      },
    ];
  });

  /* Dos monedas por tabla desde 1024px; una por tabla en pantallas más angostas. */
  const wide = ref(true);
  let media: MediaQueryList | null = null;
  const onMedia = () => (wide.value = !!media?.matches);
  onMounted(() => {
    media = window.matchMedia("(min-width: 1024px)");
    onMedia();
    media.addEventListener("change", onMedia);
  });
  onBeforeUnmount(() => media?.removeEventListener("change", onMedia));

  const currencyGroups = computed(() => {
    const size = wide.value ? 2 : 1;
    const list = currencies.value;
    return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
  });

  const onExport = () => {
    const r = report.value;
    if (!r) return;
    type Flat = { type: string; currency: string; cell: ExecutiveReportDTO["total"]["cells"][string] };
    const flat: Flat[] = rows.value.flatMap((row) =>
      currencies.value.map((c) => ({
        type: row.label,
        currency: c.symbol ?? "",
        cell: row.cells[c.currency ?? ""]!,
      })),
    );

    exportCsv<Flat>(`resumen-ejecutivo-${r.cutoff}`, [
      { header: "Tipo", value: (f) => f.type },
      { header: "Moneda", value: (f) => f.currency },
      { header: "Matrículas", value: (f) => f.cell.enrollments },
      { header: "Facturado", value: (f) => f.cell.billed },
      { header: "Cobrado", value: (f) => f.cell.collected },
      { header: "Pendiente", value: (f) => f.cell.pending },
      { header: "Canceladas", value: (f) => f.cell.cancelled },
    ], flat);
  };

  return {
    report,
    rows,
    loading,
    initializing,
    refreshing,
    apply,
    cutoffText,
    generatedText,
    totalCards,
    currencyGroups,
    onExport,
  };
};
