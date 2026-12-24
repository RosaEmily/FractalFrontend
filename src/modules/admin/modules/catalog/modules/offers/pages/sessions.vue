<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import TableSkeleton from "@/modules/admin/components/ui/table-skeleton.vue";
import { mdiArrowLeft } from "@mdi/js";
import { safeRequest } from "@/shared/utils/request";
import { DAY_OF_WEEK_OPTIONS } from "../constants/offer.constant";
import dayjs from "dayjs";
import { viewerWeekly } from "@/shared/utils/viewer-time";
import offerService from "../services/offer.service";
import type { Offer, OfferCourseItem } from "../models/offer.model";
import type { SessionsOverviewGroup } from "../models/offer-plan.model";

/**
 * Sesiones del programa, agrupadas POR CURSO.
 *
 * Es el destino del ojo del listado ("Ver sesiones generadas"). No es una tabla
 * plana de clases: el diseño (`admin/clases.jsx:231` → `AdmProgramaSesiones`)
 * agrupa por curso porque la pregunta que responde la pantalla es "¿qué cursos
 * de este programa ya tienen clases y cuáles no?".
 *
 * Por eso un curso SIN sesiones no desaparece: se muestra con su aviso propio,
 * que es justo el dato que se viene a buscar. La agrupación y el conteo de
 * dictadas los hace la API (`actions/sessions/{offer}/overview`).
 */
const route = useRoute();
const router = useRouter();

const offerId = Number(route.params.id);
const offer = ref<Offer | null>(null);
const overview = ref<SessionsOverviewGroup[]>([]);
const loading = ref(true);
const loadFailed = ref(false);

/** Un grupo por curso (lo que arma la API) junto con los datos del curso. */
const groups = computed(() =>
  overview.value.flatMap((group) => {
    const course = offer.value?.courseItems.find(
      (c) => c.id === group.offerCourseId,
    );

    return course ? [{ course, ...group }] : [];
  }),
);

const dateLabel = (value: string) => dayjs(value, "YYYY-MM-DD").format("DD/MM/YYYY");

/** "Martes · 7:00 PM–9:00 PM · Jueves · …" — el horario semanal del curso. */
const scheduleText = (course: OfferCourseItem): string =>
  course.schedules
    .map((s) => {
      const view = viewerWeekly(s.startsAt, s.endsAt, {
        day: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      });
      const day =
        DAY_OF_WEEK_OPTIONS.find((d) => d.value === view.day)?.label ??
        view.day;

      return `${day} · ${(view.startTime ?? "").slice(0, 5)}–${(view.endTime ?? "").slice(0, 5)}`;
    })
    .join(" · ");

const load = async () => {
  loading.value = true;
  loadFailed.value = false;
  const [{ data: detail }, { data: grouped }] = await Promise.all([
    safeRequest(() => offerService.edit(offerId), { showAlert: false }),
    safeRequest(() => offerService.sessionsOverview(offerId), {
      showAlert: false,
    }),
  ]);

  offer.value = (detail as Offer | null) ?? null;
  overview.value = grouped ?? [];
  loadFailed.value = !detail || !grouped;
  loading.value = false;
};

onMounted(load);
</script>

<template>
  <div>
    <!--
      Enlace, no `ButtonCore`: con el texto en el slot por defecto PrimeVue no
      reserva ancho (lo calcula del `label`) y la etiqueta salía CORTADA. Y una
      vuelta atrás es navegación, no una acción.
    -->
    <button
      type="button"
      class="inline-flex items-center gap-2 mb-4 cursor-pointer text-adm-base font-semibold text-primary-600 hover:text-primary-500"
      @click="router.push({ name: 'offers.list' })"
    >
      <HeroCore :path="mdiArrowLeft" class="size-4 shrink-0" />
      Volver a programas
    </button>

    <div
      class="bg-surface-paper border border-line rounded-adm-lg overflow-hidden shadow-sm"
    >
      <div class="px-7 py-5 border-b border-line-soft">
        <p
          class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
        >
          Sesiones del programa
        </p>
        <h2
          class="font-display text-[1.375rem] font-bold text-secondary-900 tracking-[-0.015em] mt-2"
        >
          {{ offer?.name ?? "—" }}
        </h2>
      </div>

      <div class="p-6 flex flex-col gap-3.5">
        <TableSkeleton
          v-if="loading"
          :columns="['Clase', 'Fecha', 'Hora', 'Tema', 'Estado']"
          :rows="4"
        />

        <BulkLoadError
          v-else-if="loadFailed"
          message="No pudimos cargar las sesiones del programa."
          @retry="load"
        />

        <div
          v-for="group in groups"
          v-else
          :key="group.offerCourseId"
          class="border-[1.5px] border-line rounded-adm-sm overflow-x-auto"
        >
          <!-- Cabecera del curso: quién lo dicta, cuándo y su avance. -->
          <div
            class="flex items-center gap-3.5 flex-wrap px-4 py-3 bg-admin-bg border-b border-line"
          >
            <span class="text-adm-base font-bold text-secondary-900">
              {{ group.course.name }}
            </span>
            <span class="text-adm-sm text-secondary-500">
              {{ group.course.teacherName ?? "—" }}
            </span>
            <span class="font-mono text-adm-xs text-secondary-400">
              {{ scheduleText(group.course) }}
            </span>
            <span
              class="ml-auto font-mono text-adm-xs font-bold"
              :class="
                group.total && group.done === group.total
                  ? 'text-success-DEFAULT'
                  : 'text-secondary-400'
              "
            >
              {{ group.done }}/{{ group.total }} dictadas
            </span>
          </div>

          <!--
            Un curso sin clases NO se oculta: saber cuáles faltan por generar es
            el motivo de entrar acá.
          -->
          <p
            v-if="!group.total"
            class="px-3.5 py-4 text-center text-adm-sm text-secondary-400"
          >
            Aún no se generaron sesiones para este curso.
          </p>

          <div
            v-for="(session, index) in group.sessions"
            v-else
            :key="session.id"
            class="grid min-w-[32.5rem] grid-cols-[5.625rem_5.625rem_8.125rem_1.5fr_6.875rem] gap-2.5 items-center px-4 py-2.5"
            :class="
              index === group.sessions.length - 1
                ? ''
                : 'border-b border-line-soft'
            "
          >
            <span class="font-mono text-adm-xs text-secondary-500">
              {{ session.name }}
            </span>
            <span class="font-mono text-adm-xs text-secondary-500">
              {{ dateLabel(session.sessionDate) }}
            </span>
            <span class="font-mono text-adm-xs text-secondary-400">
              {{ session.startTime.slice(0, 5) }}–{{ session.endTime.slice(0, 5) }}
            </span>
            <span class="text-adm-sm text-secondary-500 truncate">
              {{ session.topic || "—" }}
            </span>
            <StatusPill
              :label="session.done ? 'Completada' : 'Pendiente'"
              :tone="session.done ? 'success' : 'warning'"
              :dot="false"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
