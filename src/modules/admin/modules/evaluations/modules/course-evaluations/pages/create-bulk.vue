<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { mdiClose, mdiRestore } from "@mdi/js";

import {
  SelectCore,
  InputTextCore,
  InputNumberCore,
  HeroCore,
} from "@/shared/components";
import BulkFormShell from "@/modules/admin/components/ui/bulk-form-shell.vue";
import BulkCourseCard from "@/modules/admin/components/ui/bulk-course-card.vue";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import { WEIGHT_LIMIT } from "@/modules/admin/constants/numeric-limits";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import type { Offer } from "@/modules/admin/modules/catalog/modules/offers/models/offer.model";
import courseEvaluationService from "../services/course-evaluation.service";
import {
  useBulkEvaluationCards,
  MAX_SCORE,
  TARGET_WEIGHT,
} from "../composables/use-bulk-evaluation-cards";

/** Alta MASIVA del cuadro de evaluación: ver `useBulkEvaluationCards`. */
const mode = defineModel<string>("mode", { required: true });

const MODE_OPTIONS = [
  { value: "individual", label: "Un curso" },
  { value: "bulk", label: "Varios cursos" },
];

const router = useRouter();
const toastStore = useToastStore();
const saving = ref(false);
const {
  offerId,
  cards,
  loading,
  loadError,
  onOfferChange,
  sumOf,
  sumToneOf,
  filledRows,
  nameOf,
  splitCard,
  copyToOthers,
} = useBulkEvaluationCards();

const loadOffers = async (): Promise<Offer[]> => await loadActiveOffers();

const total = computed(() =>
  cards.value.reduce((acc, card) => acc + filledRows(card).length, 0),
);

const submitLabel = computed(() =>
  total.value
    ? `Crear ${total.value} evaluación${total.value === 1 ? "" : "es"}`
    : "Crear evaluaciones",
);

const onSubmit = async () => {
  if (!total.value) return;

  /*
   * Se valida acá además del servidor para no gastar un viaje: la API rechaza
   * el lote entero si un curso no suma 100, y el mensaje señalaría un solo
   * curso. Acá se nombran todos los que fallan de una vez.
   */
  const wrong = cards.value
    .filter((card) => filledRows(card).length)
    .filter((card) => Math.abs(sumOf(card) - TARGET_WEIGHT) > 0.05);

  if (wrong.length) {
    toastStore.showToastError({
      summary: "Los pesos no suman 100%",
      detail: wrong.map((c) => `${c.courseName}: ${sumOf(c)}%`).join(" · "),
    });
    return;
  }

  const body = cards.value.flatMap((card) =>
    filledRows(card).map((row) => ({
      offer_course_id: card.offerCourseId,
      evaluation_type_id: row.evaluationTypeId,
      name: nameOf(row),
      weight: Number(row.weight) || 0,
      max_score: MAX_SCORE,
    })),
  );

  saving.value = true;
  const { error } = await safeRequest(() =>
    courseEvaluationService.bulkSync(body),
  );
  saving.value = false;

  if (error) return;

  toastStore.showToastSuccess({
    summary: "Evaluaciones creadas",
    detail: `Se guardaron ${body.length} evaluación(es).`,
  });
  router.replace({ name: "courseEvaluations.list" });
};
</script>

<template>
  <BulkFormShell
    title="Crear evaluaciones en varios cursos"
    :submit-label="submitLabel"
    redirect="courseEvaluations.list"
    :loading="saving"
    :disabled="!total"
    @submit="onSubmit"
  >
    <ModeToggle v-model="mode" :options="MODE_OPTIONS" />

    <SelectCore
      v-model="offerId"
      label="Programa"
      required
      hint-label="Se listan sus cursos abajo, con una fila por tipo de evaluación."
      filter
      option-label="name"
      option-value="id"
      placeholder="Selecciona un programa"
      :service="loadOffers"
      auto-load
      @update:model-value="onOfferChange"
    />

    <FormSkeleton v-if="loading" :fields="3" />

    <BulkLoadError
      v-else-if="loadError"
      message="No se pudieron cargar los cursos del programa."
      @retry="onOfferChange"
    />

    <div
      v-else-if="offerId && !cards.length"
      class="rounded-adm-sm border-[1.5px] border-dashed border-control-border px-3.5 py-5 text-center text-sm text-secondary-400"
    >
      Este programa todavía no tiene cursos configurados.
    </div>

    <div v-else-if="cards.length" class="flex flex-col gap-3">
      <BulkCourseCard
        v-for="card in cards"
        :key="card.offerCourseId"
        :title="card.courseName"
      >
        <template #action>
          <button
            type="button"
            class="text-caption font-semibold text-primary-600 hover:underline"
            @click="splitCard(card)"
          >
            Repartir 100 % en partes iguales
          </button>
          <button
            v-if="cards.length > 1"
            type="button"
            class="text-caption font-semibold text-primary-600 hover:underline"
            @click="copyToOthers(card)"
          >
            Copiar a los demás cursos
          </button>
          <span
            class="font-mono text-caption font-bold"
            :class="sumToneOf(card)"
          >
            suma {{ sumOf(card) }}%{{
              sumOf(card) === TARGET_WEIGHT ? " ✓" : ""
            }}
          </span>
        </template>

        <div class="flex flex-col gap-2">
          <div
            v-for="row in card.rows"
            :key="row.evaluationTypeId"
            class="grid grid-cols-[1fr_5.625rem_2rem] sm:grid-cols-[110px_1fr_90px_32px] items-center gap-2 transition-opacity"
            :class="{ 'opacity-40': !row.include }"
          >
            <span class="col-span-3 sm:col-span-1 text-xs font-semibold text-secondary-500">
              {{ row.typeName }}
            </span>
            <InputTextCore
              v-model="row.name"
              :disabled="!row.include"
              :placeholder="`Nombre (si se deja vacío: ${row.typeName})`"
            />
            <InputNumberCore
              v-model="row.weight"
              :disabled="!row.include"
              :min="WEIGHT_LIMIT.min"
              :max="WEIGHT_LIMIT.max"
              :max-fraction-digits="WEIGHT_LIMIT.fractionDigits"
              placeholder="Peso %"
            />
            <button
              type="button"
              class="adm-icon-btn inline-flex size-7 items-center justify-center rounded-adm-sm text-secondary-500"
              v-tooltip.top="row.include ? 'Quitar este tipo' : 'Volver a incluir'"
              @click="row.include = !row.include"
             :aria-label="row.include ? 'Quitar este tipo' : 'Volver a incluir'">
              <HeroCore :path="row.include ? mdiClose : mdiRestore" size="16" />
            </button>
          </div>
        </div>
      </BulkCourseCard>
    </div>
  </BulkFormShell>
</template>
