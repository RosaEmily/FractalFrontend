<script setup lang="ts">
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`. */
/**
 * Campos compartidos de crear y editar una red social. Al pegar la URL
 * reconoce la plataforma por su dominio y la completa si el campo está vacío.
 */
import { watch } from "vue";
import { InputTextCore } from "@/shared/components";
import FieldPreview from "../../../components/field-preview.vue";
import FooterPreview from "../../../components/footer-preview.vue";
import { detectPlatform } from "../../../utils/content-ux";

interface Fields {
  name: { value: unknown };
  url: { value: unknown };
}

const props = defineProps<{
  fields: Fields;
  errors: Record<string, string | undefined>;
}>();

watch(
  () => props.fields.url.value,
  (url) => {
    if (String(props.fields.name.value ?? "").trim()) return;
    const platform = detectPlatform(url as string | null);
    if (platform) props.fields.name.value = platform;
  },
);
</script>

<template>
  <InputTextCore
    v-model="fields.name.value as string"
    label="Plataforma"
    :invalid="!!errors.name"
    :message-error="errors.name"
    messages-info="Se completa sola al pegar la URL. Máx. 50 caracteres."
  />
  <InputTextCore
    v-model="fields.url.value as string"
    label="URL"
    :invalid="!!errors.url"
    :message-error="errors.url"
    messages-info="Pega el enlace; si falta, se agrega https://. Máx. 255 caracteres."
  />

  <FieldPreview hint="así se ve al pie de la web">
    <FooterPreview
      :social="{
        name: fields.name.value as string | null,
        url: fields.url.value as string | null,
      }"
    />
  </FieldPreview>
</template>
