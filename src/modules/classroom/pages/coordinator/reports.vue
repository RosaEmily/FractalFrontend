<script setup lang="ts">
import { ErrorCode } from "@/shared/constants/error-code";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import {
  mdiCashClock,
  mdiCertificateOutline,
  mdiChartBoxOutline,
} from "@mdi/js";
import coordinatorService, {
  SEVERITY_TONE,
} from "../../services/coordinator.service";
import type { AttentionItemDTO, StatsDTO } from "../../dto/coordinator.dto";
import {
  AulaCard,
  AulaEmpty,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
  AulaPill,
  AulaStat,
} from "../../components/ui";
import { formatMoney, formatPercent } from "../../utils/format";

const stats = ref<StatsDTO | null>(null);
const attention = ref<AttentionItemDTO[]>([]);
const loading = ref(true);
const loadFailed = ref(false);
const latest = useLatestRequest();

/** Los avisos de cierre (certificados sin emitir y pagos pendientes): la API los filtra con `scope=reports`. */
const items = attention;

/**
 * Cobrado del mes, por moneda. Nunca se suman: `transactions.currency` es texto
 * libre, así que un total único mezclaría soles con dólares.
 */
const revenue = computed(() => stats.value?.revenue.current ?? []);

const load = async () => {
  const isCurrent = latest.begin();
  loading.value = true;
  loadFailed.value = false;
  const [statsRes, attentionRes] = await Promise.all([
    safeRequest(() => coordinatorService.stats(), { showAlert: false }),
    safeRequest(() => coordinatorService.attention("reports"), { showAlert: false }),
  ]);
  if (!isCurrent()) return;

  // Una petición cancelada por duplicada no es un fallo.
  const failed = [statsRes, attentionRes].some(
    (res) => res.error && res.error.code !== ErrorCode.REQUEST_CANCELLED,
  );
  loadFailed.value = failed;
  if (!failed) {
    stats.value = statsRes.data ?? stats.value;
    attention.value = attentionRes.data ?? attention.value;
  }
  loading.value = false;
};

onMounted(load);
onBeforeUnmount(latest.cancel);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CIERRES"
      title="Cierres y pagos"
      sub="Los tres cierres que nadie automatiza: actas, certificados y pagos."
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="4" />

    <AulaEmpty
      v-else-if="loadFailed"
      title="No pudimos cargar los cierres"
      sub="Revisa tu conexión e inténtalo de nuevo."
    >
      <button type="button" class="text-adm-base font-semibold text-primary-500 underline cursor-pointer" @click="load">
        Reintentar
      </button>
    </AulaEmpty>

    <template v-else>
      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3 mb-6">
        <AulaStat
          label="Cobrado del mes"
          :value="
            revenue.length
              ? revenue
                  .map((r) => `${r.currency} ${formatMoney(r.total, '')}`)
                  .join(' · ')
              : '—'
          "
          delta="por moneda, nunca sumado"
          :icon="mdiCashClock"
          tone="success"
        />
        <AulaStat
          label="Matrículas del mes"
          :value="stats?.enrollments.current || '—'"
          :delta="`${stats?.enrollments.previous ?? 0} el mes anterior`"
          :icon="mdiChartBoxOutline"
        />
        <AulaStat
          label="Tasa de aprobación"
          :value="formatPercent(stats?.approval.rate)"
          :delta="
            stats?.approval.rate === null
              ? 'Sin notas finales todavía'
              : `${stats?.approval.approved ?? 0} de ${stats?.approval.total ?? 0}`
          "
          :icon="mdiCertificateOutline"
          tone="warning"
        />
      </div>

      <h2
        class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
      >
        Pendientes de cierre
      </h2>

      <AulaCard v-if="items.length" pad="sm">
        <div
          v-for="item in items"
          :key="item.key"
          class="flex items-start gap-2.5 px-2 py-3 border-b border-line-soft last:border-0"
        >
          <AulaPill
            :tone="(SEVERITY_TONE[item.severity] ?? 'info') as never"
            size="sm"
          >
            {{ item.count }}
          </AulaPill>
          <div class="min-w-0">
            <p class="text-secondary-900">{{ item.title }}</p>
            <p class="text-adm-sm text-secondary-500 mt-0.5">
              {{ item.detail }}
            </p>
          </div>
        </div>
      </AulaCard>

      <AulaEmpty
        v-else
        title="No hay cierres pendientes"
        sub="Todos los certificados de alumnos aprobados están emitidos y no hay pagos vencidos."
      />

      <AulaNotice tone="info" class="mt-4">
        Los certificados se emiten en la sección Certificados. El registro de
        pagos se hace desde el panel administrativo.
      </AulaNotice>
    </template>
  </div>
</template>
