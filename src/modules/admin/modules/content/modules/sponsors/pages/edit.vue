<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { ref, computed } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore } from "@/shared/components";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import FieldPreview from "../../../components/field-preview.vue";
import SponsorPreview from "../components/sponsor-preview.vue";
import { useObjectUrl } from "@/modules/admin/composables/useObjectUrl";
import sponsorService from "../services/sponsor.service";
import type { SponsorBodyDTO } from "../dto/sponsor.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<SponsorBodyDTO>({ name: null });
const image = ref<File | null>(null);
const imageUrl = useObjectUrl(image);
const previewImage = computed(() => imageUrl.value ?? currentImage.value);
const currentImage = ref<string | null>(null);

const formSchema = z.object({
  name: z
    .string({ message: "El nombre es obligatorio" })
    .min(3, { message: "Debe tener al menos 3 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
});

const { loadingData, loadFailed, load } = useEditLoad(
  () => sponsorService.edit(identifier.value),
  (resp) => {
    initialValues.value = { name: resp.name };
    currentImage.value = resp.image;
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar Patrocinador"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="sponsors.list"
    :service="(body) => sponsorService.update(identifier, { ...body, image })"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="2"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <InputTextCore
        v-model="fields.name.value"
        label="Nombre"
        :invalid="!!errors.name"
        :message-error="errors.name"
      />
      <!-- Sin archivo nuevo se conserva el logo actual. -->
      <ImageField
        label="Logo"
        hint="Déjalo vacío para conservar el logo actual. Máximo 100 KB."
        :max-kb="100"
        :current="currentImage"
        @select="(file) => (image = file)"
        @clear="image = null"
      />

      <FieldPreview hint="así se ve en el home → Patrocinadores">
        <SponsorPreview :name="fields.name.value" :image-url="previewImage" />
      </FieldPreview>
    </template>
  </CrudForm>
</template>
