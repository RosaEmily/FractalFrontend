<script setup lang="ts">
import { ErrorCode } from "@/shared/constants/error-code";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import {
  mdiAccountGroupOutline,
  mdiAlertOutline,
  mdiCheckCircleOutline,
  mdiViewGridOutline,
} from "@mdi/js";
import coordinatorService, {
  ATTENTION_ROUTES,
} from "../../services/coordinator.service";
import type {
  AttentionItemDTO,
  ClassTodayDTO,
  QuotaDTO,
  StatsDTO,
} from "../../dto/coordinator.dto";
import {
  AulaLoadError,
  AulaCard,
  AulaEmpty,
  AulaPageHeader,
  AulaSkeleton,
  AulaStat,
} from "../../components/ui";
import { formatPercent } from "../../utils/format";
import AttentionRow from "../../components/coordinator/attention-row.vue";
import ClassesTodayCard from "../../components/coordinator/classes-today-card.vue";

const router = useRouter();

const stats = ref<StatsDTO | null>(null);
const attention = ref<AttentionItemDTO[]>([]);
const quotas = ref<QuotaDTO[]>([]);
const classes = ref<ClassTodayDTO[]>([]);
const loading = ref(true);
const loadFailed = ref(false);
const latest = useLatestRequest();

/** Alumnos activos: ya contados por la API. */
const activeStudents = computed(() => stats.value?.active_students ?? 0);

const goTo = (item: AttentionItemDTO) => {
  const route = ATTENTION_ROUTES[item.key];
  if (route) router.push({ name: route });
};

const load = async () => {
  const isCurrent = latest.begin();
  loading.value = true;
  loadFailed.value = false;
  /*
   * Las cuatro consultas son independientes: en paralelo, y cada una con su
   * propio safeRequest para que una que falle no deje la pantalla en blanco.
   */
  const [statsRes, attentionRes, quotasRes, classesRes] = await Promise.all([
    safeRequest(() => coordinatorService.stats(), { showAlert: false }),
    safeRequest(() => coordinatorService.attention("academic"), {
      showAlert: false,
    }),
    safeRequest(() => coordinatorService.quotas(), { showAlert: false }),
    safeRequest(() => coordinatorService.classesToday(), { showAlert: false }),
  ]);
  if (!isCurrent()) return;

  // Una petición cancelada por duplicada (insignias del menú) no es un fallo.
  const failed = [statsRes, attentionRes, quotasRes, classesRes].some(
    (res) => res.error && res.error.code !== ErrorCode.REQUEST_CANCELLED,
  );
  loadFailed.value = failed;
  if (!failed) {
    stats.value = statsRes.data ?? stats.value;
    attention.value = attentionRes.data ?? attention.value;
    quotas.value = quotasRes.data ?? quotas.value;
    classes.value = classesRes.data ?? classes.value;
  }
  loading.value = false;
};

onMounted(load);
onBeforeUnmount(latest.cancel);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="PANEL ACADÉMICO"
      title="Panel académico"
      sub="Lo que necesita atención en los grupos activos, y las clases de hoy."
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="5" />

    <AulaLoadError
      v-else-if="loadFailed"
      title="No pudimos cargar el panel"
      @retry="load"
    />

    <template v-else>
      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <AulaStat
          label="Alumnos activos"
          :value="activeStudents || '—'"
          :icon="mdiAccountGroupOutline"
        />
        <AulaStat
          label="Grupos con matrícula"
          :value="quotas.length || '—'"
          :icon="mdiViewGridOutline"
          tone="info"
        />
        <AulaStat
          label="Tasa de aprobación"
          :value="formatPercent(stats?.approval.rate)"
          :delta="
            stats?.approval.rate === null
              ? 'Sin notas finales todavía'
              : `${stats?.approval.approved ?? 0} de ${stats?.approval.total ?? 0}`
          "
          :icon="mdiCheckCircleOutline"
          tone="success"
        />
        <AulaStat
          label="Puntos por resolver"
          :value="attention.length || '—'"
          :icon="mdiAlertOutline"
          :tone="attention.length ? 'warning' : 'success'"
        />
      </div>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-[3fr_2fr] items-start">
        <section>
          <h2
            class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
          >
            Requiere tu atención
          </h2>
          <AulaCard v-if="attention.length" pad="sm">
            <AttentionRow
              v-for="item in attention"
              :key="item.key"
              :item="item"
              :actionable="!!ATTENTION_ROUTES[item.key]"
              @open="goTo(item)"
            />
          </AulaCard>
          <AulaEmpty
            v-else
            title="Nada pendiente por ahora"
            sub="No hay grupos bajo el mínimo, pesos sin cuadrar ni pagos vencidos. Todo en orden."
          />
        </section>

        <section>
          <h2
            class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
          >
            Clases de hoy
          </h2>
          <ClassesTodayCard :classes="classes" />
        </section>
      </div>
    </template>
  </div>
</template>
