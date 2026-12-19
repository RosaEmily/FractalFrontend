<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
import { z } from "zod";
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

import { ref } from "vue";
import { useRoute } from "vue-router";
import type { CourseBodyDTO } from "../dto/course.dto";

const route = useRoute();

const initialValues = ref<Required<Omit<CourseBodyDTO, "image_url">>>({
  name: null,
  description: null,
  price: null,
  currency_id: null,
  tags: [],
});

const identifier = ref<string>(String(route.params.id));

const activeOnly = {
  filters: {
    status: { value: 1, matchMode: FilterMatchMode.EQUALS },
  },
};


/*
 * La imagen viaja como `File`: `BaseRepository` detecta el archivo y arma el
 * multipart solo (con method spoofing en el update, porque PHP no parsea
 * multipart/form-data en PUT).
 */
const image = ref<File | null>(null);
/** Imagen ya guardada: el campo la muestra hasta que se elija otra. */
const currentImage = ref<string | null>(null);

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

const { loadingData, loadFailed, load } = useEditLoad(
  () => courseService.edit(identifier.value),
  async (resp) => {
    /*
     * La API rechaza (422) tags desactivados y el selector solo ofrece los
     * activos: se descartan los inactivos para que guardar no falle por un
     * tag que el usuario ni ve.
     */
    const activeTags = await tagService.all(activeOnly).catch(() => null);
    // El formulario se muestra después (el `apply` se espera): así el selector de
    // tags no repite esta petición y la cancela (idénticas se abortan entre sí).
    const activeIds = activeTags ? new Set(activeTags.map((tag) => tag.id)) : null;
    const tagIds = (resp.tagIds ?? []).filter(
      (id) => !activeIds || activeIds.has(id),
    );

    initialValues.value = {
      name: resp.name,
      description: resp.description,
      price: resp.priceRaw,
      currency_id: resp.currencyId,
      tags: tagIds,
    };
    currentImage.value = resp.imageUrl;
  },
);
</script>
<template>
  <CrudForm
    title="Actualizar Curso"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="courses.list"
    :service="(body) => courseService.update(identifier, { ...body, ...(image ? { image_url: image } : {}) })"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="5"
    skeleton-textarea
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <ImageField
        v-bind="IMAGE_SPECS.cover"
        label="Imagen"
        hint="JPG, PNG o WEBP. Máximo 500 KB."
        accept="image/jpeg,image/png,image/webp"
        :max-kb="500"
        :current="currentImage"
        @select="(file) => (image = file)"
        @clear="image = null"
      />

      <InputTextCore
        v-model="fields.name.value"
        label="Nombre del curso"
        :invalid="!!errors.name"
        :message-error="errors.name"
      />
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
        autoLoad
        :service="() => currencyService.all(activeOnly)"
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
