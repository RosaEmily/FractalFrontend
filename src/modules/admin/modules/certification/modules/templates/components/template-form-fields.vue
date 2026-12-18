<script setup lang="ts">
/**
 * Campos de la plantilla (crear y editar) con la vista previa en vivo al lado.
 * Los valores viven en el formulario; este componente solo los pinta.
 */
import { computed, ref } from "vue";
import { InputTextCore, SelectCore, ButtonCore } from "@/shared/components";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import TemplateLivePreview from "./template-live-preview.vue";
import {
  CERTIFICATE_DESIGNS,
  DEFAULT_CERTIFICATE_DESIGN,
  DEFAULT_CITY,
  DEFAULT_KICKER,
  DESIGN_ACCENT,
} from "../constants/designs";
import type { Ref } from "vue";

type Field = Ref<string | null | undefined>;

type FormFields = Record<
  "name" | "font_family" | "design" | "kicker" | "signer_name" | "signer_role" | "city" | "accent",
  Field
> & { is_default: Ref<boolean | null | undefined> };

const props = defineProps<{
  /* `CrudForm` tipa los campos como opcionales; el esquema los declara todos. */
  fields: Partial<FormFields>;
  errors: Record<string, string | undefined>;
  templateId?: number | string | null;
  currentBackground?: string | null;
  currentSignature?: string | null;
  backgroundHint: string;
  signatureHint: string;
}>();

const emit = defineEmits<{
  background: [file: File | null];
  signature: [file: File | null];
}>();

/* Refs del formulario: se enlazan desde aquí, no se mutan como props. */
const { name, font_family, design: designField, kicker, signer_name, signer_role, city, accent: accentField, is_default } =
  props.fields as FormFields;

const background = ref<File | null>(null);
const signature = ref<File | null>(null);

const design = computed(() => designField.value || DEFAULT_CERTIFICATE_DESIGN);
const accent = computed({
  get: () => accentField.value || DESIGN_ACCENT[design.value] || "",
  set: (value: string) => (accentField.value = value),
});

const settings = computed(() => ({
  design: design.value,
  kicker: kicker.value,
  signer_name: signer_name.value,
  signer_role: signer_role.value,
  city: city.value,
  accent: accentField.value,
}));

const pick = (kind: "background" | "signature", file: File | null) => {
  if (kind === "background") {
    background.value = file;
    emit("background", file);
  } else {
    signature.value = file;
    emit("signature", file);
  }
};
</script>

<template>
  <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
    <div class="flex min-w-0 flex-col gap-4">
      <InputTextCore
        v-model="name"
        label="Nombre"
        required
        :invalid="!!errors.name"
        :message-error="errors.name"
      />

      <InputTextCore
        v-model="font_family"
        label="Tipografía"
        required
        hint-label="Ej: Bricolage Grotesque, Inter Tight."
        :invalid="!!errors.font_family"
        :message-error="errors.font_family"
      />

      <ToggleCheck
        label="Plantilla por defecto"
        :on="!!is_default"
        @toggle="is_default = $event"
      />
      <p class="-mt-2 text-adm-sm text-secondary-500">
        La usan los certificados que se emiten solos (cursos de una línea de
        carrera). Solo una plantilla puede serlo.
      </p>

      <SelectCore
        v-model="designField"
        label="Diseño del certificado"
        :options="[...CERTIFICATE_DESIGNS]"
        option-label="label"
        option-value="value"
        hint-label="Se usa cuando la plantilla no tiene imagen de fondo."
      />

      <div class="flex flex-col gap-1">
        <label class="text-adm-sm font-semibold text-secondary-700" for="template-accent">
          Color de acento
        </label>
        <div class="flex items-center gap-3">
          <input
            id="template-accent"
            v-model="accent"
            type="color"
            class="h-9 w-14 cursor-pointer rounded-md border border-control-border bg-white p-1"
          />
          <span class="font-mono text-adm-sm text-secondary-500">{{ accent }}</span>
          <ButtonCore
            v-if="accentField"
            class="!w-auto"
            label="Restablecer"
            severity="secondary"
            text
            @click="accentField = null"
          />
        </div>
      </div>

      <InputTextCore
        v-model="kicker"
        label="Texto superior"
        :placeholder="DEFAULT_KICKER"
        hint-label="Línea pequeña sobre el título. Vacío usa el texto por defecto."
        :invalid="!!errors.kicker"
        :message-error="errors.kicker"
      />

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InputTextCore
          v-model="signer_name"
          label="Nombre del firmante"
          :invalid="!!errors.signer_name"
          :message-error="errors.signer_name"
        />
        <InputTextCore
          v-model="signer_role"
          label="Cargo del firmante"
          :invalid="!!errors.signer_role"
          :message-error="errors.signer_role"
        />
      </div>

      <InputTextCore
        v-model="city"
        label="Ciudad de emisión"
        :placeholder="DEFAULT_CITY"
        :invalid="!!errors.city"
        :message-error="errors.city"
      />

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ImageField
          label="Imagen de fondo"
          :hint="backgroundHint"
          accept="image/jpeg,image/png,image/webp"
          :current="currentBackground"
          @select="(file) => pick('background', file)"
          @clear="pick('background', null)"
        />
        <ImageField
          label="Imagen de firma"
          :hint="signatureHint"
          accept="image/jpeg,image/png,image/webp"
          :current="currentSignature"
          @select="(file) => pick('signature', file)"
          @clear="pick('signature', null)"
        />
      </div>
    </div>

    <div class="min-w-0 xl:sticky xl:top-4 xl:self-start">
      <h3 class="mb-2 text-adm-sm font-semibold text-secondary-700">Vista previa</h3>
      <TemplateLivePreview
        :template-id="templateId"
        :settings="settings"
        :background="background"
        :signature="signature"
      />
    </div>
  </div>
</template>
