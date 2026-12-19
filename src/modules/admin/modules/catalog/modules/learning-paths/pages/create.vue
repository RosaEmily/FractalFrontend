<script setup lang="ts">
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
import { z } from "zod";
import { onMounted, ref } from "vue";
import {
  InputTextCore,
  InputNumberCore,
  TextAreaCore,
  SelectCore,
  MultiselectCore,
} from "@/shared/components";
import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import CourseOrderList from "../components/CourseOrderList.vue";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import { FilterMatchMode } from "@primevue/core";

import learningPathService, {
  toCourseItems,
} from "../services/learning-path.service";
import courseService from "../../courses/services/course.service";
import currencyService from "../../currencies/services/currency.service";
import type { LearningPathBodyDTO } from "../dto/learning-path.dto";
import type { Currency } from "../../currencies/models/currency.model";

/** El formulario guarda solo los ids de los cursos; el orden se arma al enviar. */
type FormValues = Omit<LearningPathBodyDTO, "courses"> & { courses: number[] };

const initialValues = ref<FormValues>({
  name: null,
  description: null,
  price: null,
  currency_id: null,
  courses: [],
});

/*
 * Las monedas se piden ANTES de pintar el formulario: así la moneda por defecto
 * entra en los valores iniciales (no cuenta como cambio sin guardar y
 * "Guardar y crear otro" la conserva).
 */
const currencies = ref<Currency[]>([]);
const ready = ref(false);

onMounted(async () => {
  try {
    currencies.value = await currencyService.all(activeOnly);
  } catch {
    currencies.value = [];
  }
  // Una sola activa, o la primera: casi siempre es la moneda del negocio.
  initialValues.value = {
    ...initialValues.value,
    currency_id: currencies.value[0]?.id ?? null,
  };
  ready.value = true;
});

const activeOnly = {
  filters: {
    status: { value: 1, matchMode: FilterMatchMode.EQUALS },
  },
};

const formSchema = z.object({
  name: z
    .string({ message: "El campo nombre es obligatorio" })
    .min(4, { message: "Debe tener al menos 4 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  description: z
    .string({ message: "El campo descripción es obligatorio" })
    .min(6, { message: "Debe tener al menos 6 caracteres" })
    .max(500, { message: "No puede tener más de 500 caracteres" }),
  price: z
    .number({ message: "El precio es obligatorio" })
    .min(0, { message: "El precio no puede ser negativo" })
    .max(99999999.99, { message: "El precio excede el máximo permitido" }),
  currency_id: z.number({ message: "Debe seleccionar una moneda" }),
  courses: z
    .array(z.number())
    .min(1, { message: "Debe seleccionar al menos un curso" }),
});


/*
 * La imagen viaja como `File`: `BaseRepository` detecta el archivo y arma el
 * multipart solo.
 */
const image = ref<File | null>(null);

const onSubmit = (body: FormValues) =>
  learningPathService.create({
    ...body,
    image_url: image.value,
    courses: toCourseItems(body.courses),
  } as never);
</script>
<template>
  <CrudForm
    :loading-data="!ready"
    :skeleton-fields="4"
    skeleton-textarea
    title="Crear Línea de Carrera"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="learningPaths.list"
    :service="onSubmit"
  >
    <template #default="{ fields, errors }">
      <ImageField
        v-bind="IMAGE_SPECS.cover"
        label="Imagen"
        hint="JPG, PNG o WEBP. Máximo 500 KB."
        accept="image/jpeg,image/png,image/webp"
        :max-kb="500"
        @select="(file) => (image = file)"
        @clear="image = null"
      />

      <InputTextCore
        v-model="fields.name.value"
        label="Nombre de la línea"
        :invalid="!!errors.name"
        :message-error="errors.name"
      />
      <TextAreaCore
        v-model="fields.description.value"
        label="Descripción"
        :invalid="!!errors.description"
        :message-error="errors.description"
      />
      <InputNumberCore
        v-model="fields.price.value"
        label="Precio de la línea"
        :invalid="!!errors.price"
        :message-error="errors.price"
        :messages-info="[
          'Precio de referencia para el catálogo; cada programa puede ajustarlo.',
        ]"
        :min="0"
        :min-fraction-digits="2"
        :max-fraction-digits="2"
        placeholder="0.00"
      />
      <SelectCore
        v-model="fields.currency_id.value"
        label="Moneda"
        optionLabel="name"
        optionValue="id"
        placeholder="Seleccione la moneda"
        :invalid="!!errors.currency_id"
        :message-error="errors.currency_id"
        :options="currencies"
      />
      <MultiselectCore
        v-model="fields.courses.value"
        label="Cursos de la línea"
        hint-label="Elígelos aquí y ordénalos abajo."
        filter
        optionLabel="name"
        optionValue="id"
        placeholder="Seleccione los cursos"
        :invalid="!!errors.courses"
        :message-error="errors.courses"
        autoLoad
        :service="() => courseService.all(activeOnly)"
      />
      <CourseOrderList
        :model-value="fields.courses.value as unknown as number[]"
        @update:model-value="fields.courses.value = $event as never"
      />
    </template>
  </CrudForm>
</template>
