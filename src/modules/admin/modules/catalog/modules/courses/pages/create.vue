<script setup lang="ts">
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
import { z } from "zod";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import {
  InputTextCore,
  InputNumberCore,
  TextAreaCore,
  SelectCore,
  MultiselectCore,
} from "@/shared/components";
import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import { FilterMatchMode } from "@primevue/core";

import courseService from "../services/course.service";
import currencyService from "../../currencies/services/currency.service";
import tagService from "../../tags/services/tag.service";
import type { CourseBodyDTO } from "../dto/course.dto";
import type { Currency } from "../../currencies/models/currency.model";
import { formatMoney } from "@/shared/utils/catalog-ux";

const route = useRoute();

const initialValues = ref<CourseBodyDTO & { tags: number[] }>({
  name: null,
  description: null,
  price: null,
  currency_id: null,
  tags: [],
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
  // "Duplicar": precarga el formulario con el curso de origen (sin imagen).
  const from = route.query.from;
  if (typeof from === "string" && from) {
    try {
      const source = await courseService.edit(from);
      if (source) {
        initialValues.value = {
          name: `${source.name} (copia)`,
          description: source.description,
          price: source.priceRaw,
          currency_id: source.currencyId,
          tags: source.tagIds ?? [],
        };
      }
    } catch {
      /* si el origen no carga, el formulario queda vacío */
    }
  }
  ready.value = true;
});

const pricePreview = (price: unknown, currencyId: unknown): string => {
  const currency = currencies.value.find((c) => c.id === currencyId);
  return formatMoney(
    typeof price === "number" ? price : null,
    currency?.symbol,
    currency?.decimalPlaces ?? 2,
  );
};

/** Aviso (no bloquea) si ya hay un curso con ese nombre. */
const duplicatedName = ref(false);
const checkDuplicatedName = async (name: unknown) => {
  duplicatedName.value = false;
  const value = typeof name === "string" ? name.trim() : "";
  if (value.length < 4) return;
  try {
    const found = await courseService.all({
      filters: { name: { value, matchMode: FilterMatchMode.EQUALS } },
    });
    duplicatedName.value = found.length > 0;
  } catch {
    duplicatedName.value = false;
  }
};
const nameInfo = computed(() =>
  duplicatedName.value
    ? [
        "Ya existe un curso con este nombre. Puedes continuar si es intencional.",
      ]
    : [],
);

/*
 * La imagen viaja como `File`: `BaseRepository` detecta el archivo y arma el
 * multipart solo (con method spoofing en el update, porque PHP no parsea
 * multipart/form-data en PUT).
 */
const image = ref<File | null>(null);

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
  tags: z.array(z.number()).optional(),
});

</script>
<template>
  <CrudForm
    :loading-data="!ready"
    :skeleton-fields="5"
    skeleton-textarea
    title="Crear Curso"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="courses.list"
    :service="(body) => courseService.create({ ...body, image_url: image })"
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

      <div @focusout="checkDuplicatedName(fields.name.value)">
        <InputTextCore
          v-model="fields.name.value"
          label="Nombre del curso"
          :invalid="!!errors.name"
          :message-error="errors.name"
          :messages-info="nameInfo"
        />
      </div>
      <TextAreaCore
        v-model="fields.description.value"
        label="Descripción"
        :invalid="!!errors.description"
        :message-error="errors.description"
        :messages-info="['Se muestra en la landing y en el detalle del curso.']"
      />
      <InputNumberCore
        v-model="fields.price.value"
        label="Precio base"
        :invalid="!!errors.price"
        :message-error="errors.price"
        :messages-info="[
          'Precio de referencia del curso suelto; cada programa puede ofrecerlo con su propio precio de cohorte.',
          ...(pricePreview(fields.price.value, fields.currency_id.value)
            ? [
                `Se mostrará como ${pricePreview(fields.price.value, fields.currency_id.value)}`,
              ]
            : []),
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
        v-model="fields.tags.value"
        label="Tags"
        filter
        optionLabel="name"
        optionValue="id"
        placeholder="Seleccione los tags"
        autoLoad
        :service="() => tagService.all(activeOnly)"
      />
    </template>
  </CrudForm>
</template>
