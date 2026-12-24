<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { mdiClose } from "@mdi/js";

import { SelectCore, InputTextCore, HeroCore } from "@/shared/components";
import BulkFormShell from "@/modules/admin/components/ui/bulk-form-shell.vue";
import BulkCourseCard from "@/modules/admin/components/ui/bulk-course-card.vue";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import { safeRequest } from "@/shared/utils/request";
import { ErrorCode } from "@/shared/constants/error-code";
import { limaToViewer } from "@/shared/utils/viewer-time";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { useToastStore } from "@/shared/stores/useToastStore";
import offerService, { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import type { Offer } from "@/modules/admin/modules/catalog/modules/offers/models/offer.model";
import classSessionService from "../services/class-session.service";
import {
  buildBulkRows,
  validateBulkRows,
  type BulkRow,
  type ExistingBySchedule,
  describeSkipped,
  describeErrors,
} from "../utils/class-session-bulk";
import { isDuplicateDate } from "@/shared/utils/catalog-ux";
import { FilterMatchMode } from "@primevue/core";

/**
 * Alta MASIVA de clases: se elige un programa y se genera una clase por cada
 * uno de sus cursos, con el horario y la próxima fecha ya derivados.
 *
 * ⚠️ Usa `bulkStore` (`actions/bulk-store`), que hace UPSERT y NUNCA borra. El
 * endpoint parecido `offers/actions/sessions/{offer}` sincroniza: borra las
 * clases del horario que no vengan en el payload. Acá se mandan solo las
 * tarjetas visibles, así que sincronizar borraría clases existentes con su
 * asistencia.
 */

/** El modo lo controla la página `create`: acá solo se emite para volver. */
const mode = defineModel<string>("mode", { required: true });

const MODE_OPTIONS = [
  { value: "individual", label: "Una clase" },
  { value: "bulk", label: "Generar varias" },
];

const router = useRouter();
const toastStore = useToastStore();

const offerId = ref<number | null>(null);
const rows = ref<BulkRow[]>([]);
const loadingCourses = ref(false);
const saving = ref(false);
const loadError = ref(false);
/** Cursos con algún horario sin fecha libre dentro de su rango. */
const outOfRange = ref<string[]>([]);
const latest = useLatestRequest();

/*
 * ⚠️ La exclusión es PERSISTENTE, como en el diseño: quitar una tarjeta excluye
 * ese curso, y volver a elegir el mismo programa repone solo las que faltan,
 * nunca las que ya se quitaron a mano. Vive fuera de `rows` justamente para
 * sobrevivir a que la fila se borre.
 */
const excluded = ref<Record<number, Set<number>>>({});

const loadOffers = async (): Promise<Offer[]> =>
  await loadActiveOffers();

/** Programa al que pertenecen las filas actuales. */
let rowsOffer: number | null = null;

const onOfferChange = async () => {
  const isCurrent = latest.begin();
  loadError.value = false;
  loadingCourses.value = false;
  outOfRange.value = [];
  if (!offerId.value) {
    rows.value = [];
    rowsOffer = null;
    return;
  }

  const currentOffer = offerId.value;
  // Las filas de otro programa no deben colarse al crear las clases de este.
  if (rowsOffer !== currentOffer) rows.value = [];
  rowsOffer = currentOffer;
  loadingCourses.value = true;
  const { data, status } = await safeRequest(
    () => offerService.edit(currentOffer),
    { showAlert: false },
  );
  if (!isCurrent()) return;
  if (!status || !data) {
    loadingCourses.value = false;
    loadError.value = true;
    return;
  }

  /*
   * Clases ya guardadas por horario, para seguir la numeración ("Sesión N+1") y
   * la fecha (una semana después de la última). Una sola petición para todo el
   * programa; si falla, las tarjetas salen con los valores por defecto.
   */
  const scheduleIds = data.courseItems.flatMap((item) =>
    (item.schedules ?? []).map((s) => s.id).filter((id): id is number => !!id),
  );
  const existing: ExistingBySchedule = new Map();
  if (scheduleIds.length) {
    try {
      const sessions = await classSessionService.all({
        filters: {
          schedule_id: { value: scheduleIds, matchMode: FilterMatchMode.IN },
        },
      });
      for (const session of sessions) {
        if (!session.scheduleId) continue;
        const entry = existing.get(session.scheduleId) ?? {
          names: [],
          dates: [],
        };
        entry.names.push(session.name);
        entry.dates.push(session.sessionDateRaw);
        existing.set(session.scheduleId, entry);
      }
    } catch {
      existing.clear();
    }
  }
  if (!isCurrent()) return;
  loadingCourses.value = false;

  const excludedHere = excluded.value[currentOffer] ?? new Set<number>();
  const already = new Set(rows.value.map((r) => r.scheduleId));
  const omitted = new Set<string>();
  const nuevas = buildBulkRows(
    data.courseItems,
    existing,
    (id) => already.has(id) || excludedHere.has(id),
    (courseName) => omitted.add(courseName),
  );
  outOfRange.value = [...omitted];

  rows.value = [...rows.value, ...nuevas];
};

const removeRow = (scheduleId: number) => {
  if (!offerId.value) return;
  if (!excluded.value[offerId.value]) {
    excluded.value[offerId.value] = new Set<number>();
  }
  excluded.value[offerId.value]?.add(scheduleId);
  rows.value = rows.value.filter((r) => r.scheduleId !== scheduleId);
};

const viewerDate = (row: BulkRow): string =>
  row.startTime
    ? limaToViewer(row.sessionDate, row.startTime).date
    : row.sessionDate;

const submitLabel = computed(() => {
  const n = rows.value.length;
  return n ? `Crear ${n} clase${n === 1 ? "" : "s"}` : "Crear clases";
});

const onSubmit = async () => {
  if (!rows.value.length) return;

  // Mismas reglas del alta individual, fila por fila, antes de gastar el viaje.
  const invalid = validateBulkRows(rows.value);
  if (invalid.length) {
    toastStore.showToastError({
      summary: `${invalid.length} clase(s) con datos inválidos`,
      detail: invalid.join(" · "),
    });
    return;
  }

  saving.value = true;
  const sent = [...rows.value];
  const { data, error } = await safeRequest(() =>
    classSessionService.bulkStore({
      sessions: sent.map((r) => ({
        schedule_id: r.scheduleId,
        session_date: r.sessionDate,
        start_time: r.startTime,
        end_time: r.endTime,
        name: r.name,
        topic: r.topic || null,
        meet_link: r.meetLink || null,
      })),
    }),
    { showAlert: false },
  );
  saving.value = false;

  if (error && error.code !== ErrorCode.REQUEST_CANCELLED) {
    // El cartel general solo dice "Formulario incorrecto": aquí va el motivo.
    toastStore.showToastError({
      summary: "No se guardaron las clases",
      detail: describeErrors(error.details, sent) || error.message,
    });
  }
  if (error || !data) return;

  /*
   * El servidor responde 200 aunque omita filas. Hay que avisar de lo omitido:
   * si no, el usuario cree que se guardaron todas.
   */
  const done = [
    data.created ? `${data.created} creada(s)` : "",
    data.updated ? `${data.updated} actualizada(s)` : "",
  ]
    .filter(Boolean)
    .join(" y ");

  if (data.skipped.length) {
    toastStore.showToastError({
      summary: "Algunas clases no se guardaron",
      detail: `${done || "Ninguna guardada"}. ${describeSkipped(data.skipped)}`,
    });
  } else {
    toastStore.showToastSuccess({
      summary: "Clases guardadas",
      detail: `${done || "Sin cambios"}.`,
    });
  }

  router.replace({ name: "classSessions.list" });
};
</script>

<template>
  <BulkFormShell
    title="Generar varias clases"
    :submit-label="submitLabel"
    redirect="classSessions.list"
    :loading="saving"
    :disabled="!rows.length"
    @submit="onSubmit"
  >
    <ModeToggle v-model="mode" :options="MODE_OPTIONS" />

    <SelectCore
      v-model="offerId"
      label="Programa"
      required
      hint-label="Se listan todos sus cursos abajo, uno por horario."
      filter
      option-label="name"
      option-value="id"
      placeholder="Selecciona un programa"
      :service="loadOffers"
      auto-load
      @update:model-value="onOfferChange"
    />

    <!--
      Orden del diseño: guard → carga → vacío → datos. Nunca se muestra "no hay
      nada" mientras todavía está cargando.
    -->
    <FormSkeleton v-if="loadingCourses" :fields="3" />

    <BulkLoadError
      v-else-if="loadError"
      message="No se pudieron cargar los cursos del programa."
      @retry="onOfferChange"
    />

    <div
      v-else-if="offerId && !rows.length && !outOfRange.length"
      class="rounded-adm-sm border-[1.5px] border-dashed border-control-border px-3.5 py-5 text-center text-sm text-secondary-400"
    >
      Ya agregaste todos los horarios de este programa. Vuelve a elegirlo
      después de guardar para traer los que falten.
    </div>

    <div v-else-if="rows.length" class="flex flex-col gap-2.5">
      <BulkCourseCard
        v-for="row in rows"
        :key="row.scheduleId"
        :title="row.courseName"
        :meta="`${row.scheduleLabel} · ${viewerDate(row)}`"
      >
        <template #action>
          <button
            type="button"
            class="adm-icon-btn inline-flex size-7 items-center justify-center rounded-adm-sm text-secondary-500"
            v-tooltip.top="'Quitar este horario'"
            @click="removeRow(row.scheduleId)"
           aria-label="Quitar este horario">
            <HeroCore :path="mdiClose" size="16" />
          </button>
        </template>

        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1.4fr_1.4fr]">
          <InputTextCore v-model="row.name" placeholder="Sesión 1" />
          <InputTextCore v-model="row.topic" placeholder="Tema de la clase" />
          <InputTextCore
            v-model="row.meetLink"
            placeholder="Enlace (Meet/Zoom)"
          />
        </div>
        <p
          v-if="isDuplicateDate(row.sessionDate, row.existingDates)"
          class="mt-2 text-xs text-amber-deep"
        >
          Este horario ya tiene una clase el {{ viewerDate(row) }}: se
          actualizará con estos datos.
        </p>
      </BulkCourseCard>
    </div>

    <p
      v-if="!loadingCourses && !loadError && outOfRange.length"
      class="text-xs text-amber-deep"
    >
      Sin fechas libres dentro del rango del curso: {{ outOfRange.join(", ") }}.
    </p>
  </BulkFormShell>
</template>
