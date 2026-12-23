<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

import { SelectCore, DatePicketCore } from "@/shared/components";
import BulkFormShell from "@/modules/admin/components/ui/bulk-form-shell.vue";
import BulkCourseCard from "@/modules/admin/components/ui/bulk-course-card.vue";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import type { Offer } from "@/modules/admin/modules/catalog/modules/offers/models/offer.model";
import certificateService from "../services/certificate.service";
import { useBulkCertificateCards } from "../composables/use-bulk-certificate-cards";

/** Emisión MASIVA de certificados: ver `useBulkCertificateCards`. */
const mode = defineModel<string>("mode", { required: true });

const MODE_OPTIONS = [
  { value: "individual", label: "Un estudiante" },
  { value: "bulk", label: "Varios estudiantes" },
];

const router = useRouter();
const toastStore = useToastStore();
const saving = ref(false);
const {
  offerId,
  cards,
  loading,
  loadError,
  templates,
  onOfferChange,
  selectedOf,
} = useBulkCertificateCards();

const loadOffers = async (): Promise<Offer[]> => await loadActiveOffers();

const total = computed(() =>
  cards.value.reduce((acc, card) => acc + selectedOf(card).length, 0),
);

const submitLabel = computed(() =>
  total.value
    ? `Emitir ${total.value} certificado${total.value === 1 ? "" : "s"}`
    : "Emitir certificados",
);

const onSubmit = async () => {
  if (!total.value) return;

  // La plantilla es obligatoria por curso: sin ella el certificado no se puede
  // componer, y la API rechazaría el lote entero.
  const missing = cards.value
    .filter((c) => selectedOf(c).length && !c.templateId)
    .map((c) => c.courseName);

  if (missing.length) {
    toastStore.showToastError({
      summary: "Falta la plantilla",
      detail: `Elige una plantilla en: ${missing.join(" · ")}`,
    });
    return;
  }

  const body = {
    items: cards.value
      .filter((card) => selectedOf(card).length)
      .map((card) => ({
        certificate_template_id: card.templateId as number,
        issued_date: card.issuedDate,
        enrollment_course_ids: selectedOf(card).map(
          (s) => s.enrollmentCourseId,
        ),
      })),
  };

  saving.value = true;
  const { data, error } = await safeRequest(() =>
    certificateService.bulkIssue(body),
  );
  saving.value = false;

  if (error || !data) return;

  /*
   * El servidor omite a quien ya tiene certificado o no aprobó, y responde 200
   * igual. Hay que decirlo: si no, el usuario cree que se emitieron todos.
   */
  if (data.skipped.length) {
    toastStore.showToastError({
      summary: "Algunos certificados no se emitieron",
      detail: `${data.issued} emitido(s). ${data.skipped.length} omitido(s) por estar ya certificados o sin nota aprobatoria.`,
    });
  } else {
    toastStore.showToastSuccess({
      summary: "Certificados emitidos",
      detail: `Se emitieron ${data.issued} certificado(s).`,
    });
  }

  router.replace({ name: "certificates.list" });
};
</script>

<template>
  <BulkFormShell
    title="Emitir certificados a varios estudiantes"
    :submit-label="submitLabel"
    redirect="certificates.list"
    :loading="saving"
    :disabled="!total"
    @submit="onSubmit"
  >
    <ModeToggle v-model="mode" :options="MODE_OPTIONS" />

    <SelectCore
      v-model="offerId"
      label="Programa (cohorte)"
      required
      hint-label="Cada curso lleva su propia plantilla y fecha de emisión."
      filter
      option-label="name"
      option-value="id"
      placeholder="Selecciona una cohorte"
      :service="loadOffers"
      auto-load
      @update:model-value="onOfferChange"
    />

    <FormSkeleton v-if="loading" :fields="3" />

    <BulkLoadError
      v-else-if="loadError"
      message="No se pudieron cargar los cursos ni los estudiantes aprobados."
      @retry="onOfferChange"
    />

    <div
      v-else-if="offerId && !cards.length"
      class="rounded-adm-sm border-[1.5px] border-dashed border-control-border px-3.5 py-5 text-center text-sm text-secondary-400"
    >
      Esta cohorte todavía no tiene cursos configurados.
    </div>

    <div v-else-if="cards.length" class="flex flex-col gap-3">
      <BulkCourseCard
        v-for="card in cards"
        :key="card.courseName"
        :title="card.courseName"
        :meta="`${card.students.length} aprobado${card.students.length === 1 ? '' : 's'}`"
      >
        <!--
          El texto del vacío depende del filtro: "ninguno aprobó todavía" dice
          algo distinto de "el curso no tiene alumnos".
        -->
        <p
          v-if="!card.students.length"
          class="py-2 text-center text-xs text-secondary-400"
        >
          Ningún estudiante tiene nota final aprobatoria todavía en este curso.
        </p>

        <div v-else class="flex flex-col gap-3">
          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <SelectCore
              v-model="card.templateId"
              option-label="name"
              option-value="id"
              placeholder="Selecciona una plantilla"
              :options="templates"
            />
            <DatePicketCore
              v-model="card.issuedDate"
              dayjs-format-value="YYYY-MM-DD"
              :max-date="new Date()"
              placeholder="Fecha de emisión (hoy si se deja vacía)"
            />
          </div>

          <div class="flex flex-col gap-2">
            <div
              v-for="student in card.students"
              :key="student.enrollmentCourseId"
              class="flex items-center gap-3.5 transition-opacity"
              :class="{ 'opacity-45': !student.include }"
            >
              <ToggleCheck
                :label="student.studentName"
                :on="student.include"
                class="flex-1"
                @toggle="student.include = $event"
              />
              <span
                class="font-display text-[0.938rem] font-bold text-secondary-900"
              >
                {{ student.score?.toFixed(1) ?? "—" }}
              </span>
              <StatusPill tone="success" label="Aprobado" />
            </div>
          </div>
        </div>
      </BulkCourseCard>
    </div>
  </BulkFormShell>
</template>
