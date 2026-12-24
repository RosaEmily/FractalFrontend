<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { TextAreaCore, InputNumberCore } from "@/shared/components";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import { useToastStore } from "@/shared/stores/useToastStore";
import { safeRequest } from "@/shared/utils/request";
import testimonialService from "../services/testimonial.service";
import type { TestimonialUpdateBodyDTO } from "../dto/testimonial.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<TestimonialUpdateBodyDTO>({
  rating: undefined,
  body: undefined,
});

/** Solo lectura: quién y de qué es, para dar contexto al curar. */
const subjectLabel = ref<string>("");
const studentLabel = ref<string>("");

const formSchema = z.object({
  rating: z
    .number({ message: "Ingresa la calificación" })
    .min(0.5, { message: "Mínimo 0.5 estrellas" })
    .max(5, { message: "Máximo 5 estrellas" }),
  body: z
    .string({ message: "Ingresa el texto del testimonio" })
    .min(1, { message: "Ingresa el texto del testimonio" })
    .max(2000, { message: "Máximo 2000 caracteres" }),
});

/*
 * Destacar es un permiso aparte de editar y la API lo guarda por su propio
 * endpoint: no viaja en el payload del formulario. Sin permiso el toggle no
 * se muestra.
 */
const toastStore = useToastStore();
const canFeature = computed(() => useUserStore().can("TESTIMONIALS_FEATURE"));
const featured = ref<boolean>(false);
const bodyHash = ref<string>("");

const toggleFeatured = async (value: boolean) => {
  const { status, error } = await safeRequest(
    () => testimonialService.featured([{ id: Number(identifier.value), bodyHash: bodyHash.value }], value),
    { showAlert: false },
  );

  if (status) {
    featured.value = value;
    toastStore.showToastSuccess({
      summary: "Curación editorial",
      detail: value
        ? "Testimonio destacado en la landing."
        : "Testimonio quitado de la landing.",
    });
  } else if (error?.httpCode === 409) {
    toastStore.showToastError({ detail: error.message });
    await load();
  } else {
    toastStore.showToastError({ detail: "No se pudo actualizar el destacado." });
  }
};

const { loadingData, loadFailed, load } = useEditLoad(
  () => testimonialService.edit(identifier.value),
  (resp) => {
    initialValues.value = {
      rating: resp.rating,
      body: resp.body,
    };

    featured.value = resp.isFeatured;
    bodyHash.value = resp.bodyHash;
    studentLabel.value = resp.studentName
      ? `${resp.studentName} · ${resp.studentDocument ?? ""}`
      : "—";
    subjectLabel.value = `${resp.subjectTypeLabel}: ${resp.subjectName ?? "—"}`;
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar testimonio"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="testimonials.list"
    :service="(body) => testimonialService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="3"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <!--
        De quién y de qué es: solo lectura, no se reasigna desde la edición
        (el backend ni siquiera acepta los FKs en el UpdateRequest).
      -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-2">
        <p class="text-adm-sm text-secondary-500">
          <span class="block text-adm-xs text-secondary-400 uppercase">
            Alumno
          </span>
          {{ studentLabel }}
        </p>
        <p class="text-adm-sm text-secondary-500">
          <span class="block text-adm-xs text-secondary-400 uppercase">
            Curso / Línea
          </span>
          {{ subjectLabel }}
        </p>
      </div>

      <InputNumberCore
        v-model="fields.rating!.value"
        label="Calificación"
        required
        :min="0.5"
        :max="5"
        :step="0.5"
        :min-fraction-digits="1"
        :max-fraction-digits="1"
        hint-label="Admite medias estrellas (ej. 3.5)."
        :invalid="!!errors.rating"
        :message-error="errors.rating"
      />

      <TextAreaCore
        v-model="fields.body!.value"
        label="Testimonio"
        required
        :rows="5"
        :invalid="!!errors.body"
        :message-error="errors.body"
      />

      <ToggleCheck
        v-if="canFeature"
        :on="featured"
        label="Destacado en la landing"
        hint="Solo los testimonios destacados aparecen en la web pública. Se guarda al instante."
        @toggle="toggleFeatured"
      />
    </template>
  </CrudForm>
</template>
