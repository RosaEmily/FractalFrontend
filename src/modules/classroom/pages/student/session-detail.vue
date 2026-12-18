<script setup lang="ts">
import { ErrorCode } from "@/shared/constants/error-code";
import { safeWebUrl } from "@/shared/utils/safe-url";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import {
  mdiArrowLeft,
  mdiVideoOutline,
  mdiContentCopy,
  mdiCalendarBlankOutline,
} from "@mdi/js";
import studentService from "../../services/student.service";
import type { StudentSessionDetail } from "../../models/classroom.model";
import { useToastStore } from "@/shared/stores/useToastStore";
import {
  AulaCard,
  AulaEmpty,
  AulaPageHeader,
  AulaSkeleton,
  AulaPill,
} from "../../components/ui";
import {
  formatDate,
  formatTime,
  formatTimeRange,
  joinMeta,
  weekdayLabel,
} from "../../utils/format";

const props = defineProps<{ sessionId: string }>();
const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();

/** La clase, su curso y las vecinas del curso: todo lo resuelve la API. */
const detail = ref<StudentSessionDetail | null>(null);
const loading = ref(true);
const loadFailed = ref(false);
const latest = useLatestRequest();

const session = computed(() => detail.value?.session ?? null);
const course = computed(() => detail.value?.course ?? null);
const around = computed(() => detail.value?.neighbors ?? []);

const copyLink = async () => {
  const link = safeWebUrl(session.value?.meetLink);
  if (!link) return;
  await navigator.clipboard.writeText(link);
  toastStore.showToastSuccess({ detail: "Enlace copiado." });
};

const goBack = () => {
  const from = route.query.from as string | undefined;
  if (from === "classroom.courses" && course.value) {
    router.push({ name: "classroom-course", params: { id: course.value.id } });
    return;
  }
  router.push({ name: "classroom-agenda" });
};

const load = async () => {
  const isCurrent = latest.begin();
  loading.value = true;
  loadFailed.value = false;
  const { data, error } = await safeRequest(
    () => studentService.session(props.sessionId),
    { showAlert: false },
  );
  if (!isCurrent()) return;

  // Cancelada por duplicada: la respuesta buena llega por la otra petición.
  if (error?.code === ErrorCode.REQUEST_CANCELLED) return;
  loadFailed.value = !!error;
  detail.value = error ? null : data;
  loading.value = false;
};

onMounted(load);
watch(() => props.sessionId, load);
onBeforeUnmount(latest.cancel);
</script>

<template>
  <div>
    <button
      type="button"
      class="inline-flex items-center gap-1.5 text-adm-sm text-secondary-500 mb-4 cursor-pointer hover:text-secondary-900"
      @click="goBack"
    >
      <HeroCore :path="mdiArrowLeft" class="size-3.5" />
      Volver
    </button>

    <AulaSkeleton v-if="loading" kind="panel" />

    <AulaEmpty
      v-else-if="loadFailed"
      title="No pudimos cargar la clase"
      sub="Revisa tu conexión e inténtalo de nuevo."
    >
      <button type="button" class="text-adm-base font-semibold text-primary-500 underline cursor-pointer" @click="load">
        Reintentar
      </button>
    </AulaEmpty>

    <AulaEmpty
      v-else-if="!session"
      title="Sesión no encontrada"
      sub="Puede que no pertenezca a tus cursos o que ya no exista."
    />

    <template v-else>
      <AulaPageHeader
        :eyebrow="session.courseName ?? 'CLASE'"
        :title="session.topic ?? session.name ?? 'Sesión de clase'"
        :sub="
          joinMeta(
            `${weekdayLabel(session.date)} ${formatDate(session.date, true)}`,
            formatTimeRange(session.startTime, session.endTime),
          )
        "
      />

      <!-- Clase en vivo: el enlace es lo único que el alumno viene a buscar -->
      <AulaCard
        v-if="!session.isDone && safeWebUrl(session.meetLink)"
        tone="ink"
        class="mb-5"
      >
        <span
          class="font-mono text-adm-xs text-white/60 tracking-[0.08em] uppercase"
        >
          Clase en vivo
        </span>
        <p class="text-adm-base text-white/70 mt-2 mb-4">
          La tolerancia de ingreso es de 10 minutos. Después de ese margen el
          docente puede marcarte tardanza.
        </p>
        <div class="flex flex-wrap gap-2">
          <a
            :href="safeWebUrl(session.meetLink) ?? undefined"
            target="_blank"
            rel="noopener"
            class="v3-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-primary-500 text-white text-adm-base font-semibold"
          >
            <HeroCore :path="mdiVideoOutline" class="size-4" />
            Entrar a la videollamada
          </a>
          <button
            type="button"
            class="v3-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-pill border border-white/25 text-white text-adm-base cursor-pointer"
            @click="copyLink"
          >
            <HeroCore :path="mdiContentCopy" class="size-4" />
            Copiar enlace
          </button>
        </div>
      </AulaCard>

      <!-- Clase dictada: lo relevante pasa a ser la asistencia -->
      <AulaCard v-else-if="session.isDone" class="mb-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span
              class="font-mono text-adm-xs text-secondary-400 tracking-[0.06em] uppercase"
            >
              Clase dictada
            </span>
            <p class="text-adm-base text-secondary-500 mt-2">
              El docente cerró esta clase y registró la asistencia.
            </p>
          </div>
          <div class="text-right">
            <span
              class="font-mono text-adm-xs text-secondary-400 uppercase block mb-1"
            >
              Mi asistencia
            </span>
            <AulaPill
              v-if="session.attendedLabel"
              :tone="session.attendedTone as never"
            >
              {{ session.attendedLabel }}
            </AulaPill>
            <span v-else class="text-adm-sm text-secondary-400">
              Sin registro
            </span>
          </div>
        </div>
        <p
          v-if="session.attendedAt"
          class="font-mono text-adm-xs text-secondary-400 mt-3 pt-3 border-t border-line-soft"
        >
          REGISTRADA EL {{ formatDate(session.attendedAt, true) }} A LAS
          {{ formatTime(String(session.attendedAt).split(" ")[1]) }}
        </p>
      </AulaCard>

      <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-[1fr_20rem]">
        <!-- Clases alrededor -->
        <AulaCard v-if="around.length" pad="sm">
          <p
            class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] px-2 pt-1 pb-2"
          >
            Clases del curso
          </p>
          <button
            v-for="item in around"
            :key="item.id"
            type="button"
            class="adm-row w-full flex items-center justify-between gap-4 px-2 py-2.5 border-t border-line-soft text-left cursor-pointer"
            :class="item.id === session.id ? 'bg-accent-soft rounded-adm-sm' : ''"
            @click="
              router.push({
                name: 'classroom-session',
                params: { sessionId: item.id },
                query: route.query,
              })
            "
          >
            <div class="min-w-0">
              <p class="text-secondary-900 truncate">
                {{ item.name ?? "Sesión" }}
              </p>
              <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
                {{ item.topic ?? "—" }}
              </p>
            </div>
            <div class="text-right shrink-0">
              <div class="text-adm-sm text-secondary-900">
                {{ formatDate(item.date) }}
              </div>
              <AulaPill
                :tone="item.isDone ? 'success' : 'neutral'"
                size="sm"
                class="mt-1"
              >
                {{ item.isDone ? "Dictada" : "Pendiente" }}
              </AulaPill>
            </div>
          </button>
        </AulaCard>

        <!-- Datos de la sesión -->
        <AulaCard pad="sm">
          <p
            class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] px-2 pt-1 pb-2"
          >
            Datos de la clase
          </p>
          <dl class="text-adm-sm">
            <div
              v-for="row in [
                { label: 'Curso', value: session.courseName ?? '—' },
                { label: 'Programa', value: session.offerName ?? '—' },
                { label: 'Docente', value: course?.teacherName ?? '—' },
                {
                  label: 'Fecha',
                  value: `${weekdayLabel(session.date)} ${formatDate(session.date, true)}`,
                },
                {
                  label: 'Horario',
                  value: formatTimeRange(session.startTime, session.endTime),
                },
                { label: 'Estado', value: session.isDone ? 'Dictada' : 'Pendiente' },
              ]"
              :key="row.label"
              class="flex items-start justify-between gap-3 px-2 py-2 border-t border-line-soft"
            >
              <dt class="text-secondary-500 shrink-0">{{ row.label }}</dt>
              <dd class="text-secondary-900 text-right">{{ row.value }}</dd>
            </div>
          </dl>
          <div
            v-if="course"
            class="flex items-center gap-1.5 px-2 pt-3 mt-1 border-t border-line-soft"
          >
            <HeroCore
              :path="mdiCalendarBlankOutline"
              class="size-3.5 text-secondary-400"
            />
            <button
              type="button"
              class="text-adm-sm text-primary-500 cursor-pointer"
              @click="
                router.push({
                  name: 'classroom-course',
                  params: { id: course.id },
                })
              "
            >
              Ir al curso
            </button>
          </div>
        </AulaCard>
      </div>
    </template>
  </div>
</template>
