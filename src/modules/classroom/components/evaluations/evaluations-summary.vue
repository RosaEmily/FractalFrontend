<script setup lang="ts">
import { computed } from "vue";
import {
  mdiAccountGroupOutline,
  mdiCertificateOutline,
  mdiClipboardTextOutline,
} from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { AulaCard, AulaPill } from "../ui";
import { formatScore } from "../../utils/format";
import { useInjectedEvaluationsBoard } from "../../composables/useEvaluationsBoard";

const {
  draftWeight,
  draftOk,
  rows,
  gradedCount,
  currentCourse,
  customScore,
  maxScore,
  useCustomScore,
} = useInjectedEvaluationsBoard();

const round = (n: number) => Math.round(n * 100) / 100;

const status = computed(() => {
  if (draftOk.value) return { tone: "success", text: "Los pesos suman 100%" };
  return draftWeight.value < 100
    ? {
        tone: "warning",
        text: `Faltan ${round(100 - draftWeight.value)}% por repartir`,
      }
    : { tone: "danger", text: `Sobran ${round(draftWeight.value - 100)}%` };
});

/* Cada tramo mide lo que pesa; lo que pase de 100% se recorta visualmente. */
const segments = computed(() =>
  rows.value
    .filter((r) => Number(r.weight) > 0)
    .map((r, i) => ({
      key: i,
      name: r.name || "Sin nombre",
      width: Number(r.weight),
    })),
);

const facts = computed(() => [
  {
    icon: mdiClipboardTextOutline,
    label: "Evaluaciones",
    value: `${rows.value.length || "—"}${rows.value.length ? ` · ${gradedCount.value} calificadas` : ""}`,
  },
  {
    icon: mdiAccountGroupOutline,
    label: "Alumnos",
    value: String(currentCourse.value?.students_count ?? "—"),
  },
  {
    icon: mdiCertificateOutline,
    label: "Mínima aprobatoria",
    value: `${formatScore(customScore.value)} / ${formatScore(maxScore.value)}`,
    hint: useCustomScore.value ? "la fija este grupo" : "heredada del curso",
  },
]);
</script>

<template>
  <AulaCard class="mb-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p
          class="text-adm-xs font-mono uppercase tracking-wide text-secondary-500"
        >
          Suma de pesos
        </p>
        <p
          class="font-display text-3xl font-bold text-secondary-900 tabular-nums"
        >
          {{ draftWeight }}%
        </p>
      </div>
      <AulaPill :tone="status.tone as never">{{ status.text }}</AulaPill>
    </div>

    <div
      class="mt-3 flex h-3 w-full overflow-hidden rounded-pill bg-surface-soft border border-line-soft"
      role="img"
      :aria-label="`Pesos repartidos: ${draftWeight}% de 100%`"
    >
      <span
        v-for="seg in segments"
        :key="seg.key"
        :title="`${seg.name}: ${seg.width}%`"
        class="h-full border-r border-surface-paper last:border-0"
        :class="
          draftOk || draftWeight < 100
            ? 'bg-primary-DEFAULT'
            : 'bg-danger-DEFAULT'
        "
        :style="{ width: `${seg.width}%`, opacity: 1 - (seg.key % 4) * 0.18 }"
      />
    </div>

    <dl
      class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-line-soft pt-4"
    >
      <div
        v-for="f in facts"
        :key="f.label"
        class="flex items-center gap-3 min-w-0"
      >
        <span
          class="size-9 shrink-0 rounded-lg bg-surface-soft grid place-items-center text-secondary-500"
        >
          <HeroCore :path="f.icon" class="size-4.5" />
        </span>
        <div class="min-w-0">
          <dt class="text-adm-xs text-secondary-500">{{ f.label }}</dt>
          <dd class="text-secondary-900 font-medium truncate">
            {{ f.value }}
            <span
              v-if="f.hint"
              class="text-adm-xs text-secondary-400 font-normal"
            >
              · {{ f.hint }}</span
            >
          </dd>
        </div>
      </div>
    </dl>
  </AulaCard>
</template>
