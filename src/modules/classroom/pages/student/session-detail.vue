<script setup lang="ts">
import { ErrorCode } from "@/shared/constants/error-code";
import { safeWebUrl } from "@/shared/utils/safe-url";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { mdiArrowLeft } from "@mdi/js";
import studentService from "../../services/student.service";
import type { StudentSessionDetail } from "../../models/classroom.model";
import { useToastStore } from "@/shared/stores/useToastStore";
import {
  AulaEmpty,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import SessionLiveCard from "../../components/session-detail/session-live-card.vue";
import SessionTaughtCard from "../../components/session-detail/session-taught-card.vue";
import SessionNeighboursCard from "../../components/session-detail/session-neighbours-card.vue";
import SessionDataCard from "../../components/session-detail/session-data-card.vue";
import {
  formatDate,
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

const openSession = (id: number) =>
  router.push({
    name: "classroom-session",
    params: { sessionId: id },
    query: route.query,
  });

const openCourse = () => {
  if (!course.value) return;
  router.push({ name: "classroom-course", params: { id: course.value.id } });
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

      <SessionLiveCard
        v-if="!session.isDone && safeWebUrl(session.meetLink)"
        :meet-link="session.meetLink"
        @copy="copyLink"
      />

      <SessionTaughtCard v-else-if="session.isDone" :session="session" />

      <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-[1fr_20rem]">
        <SessionNeighboursCard
          v-if="around.length"
          :items="around"
          :current-id="session.id"
          @select="openSession"
        />
        <SessionDataCard
          :session="session"
          :course="course"
          @open-course="openCourse"
        />
      </div>
    </template>
  </div>
</template>
