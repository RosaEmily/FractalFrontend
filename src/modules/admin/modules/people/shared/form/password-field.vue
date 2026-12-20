<script setup lang="ts">
import { computed } from "vue";
import { mdiCheckCircle, mdiCircleOutline, mdiContentCopy, mdiAutorenew } from "@mdi/js";
import { InputPasswordCore, ButtonCore, HeroCore } from "@/shared/components";
import { generatePassword } from "@/shared/utils/password-schema";
import { passwordRequirements } from "@/shared/utils/password-requirements";
import { useToastStore } from "@/shared/stores/useToastStore";

/**
 * Contraseña que fija un administrador: "Generar" y "Copiar" para compartir la
 * temporal, y los requisitos de la política estricta marcándose en
 * vivo mientras escribe.
 */
defineProps<{
  label: string;
  placeholder?: string;
  invalid?: boolean;
  messageError?: string;
}>();

const model = defineModel<string | null>({ default: null });
const toast = useToastStore();

const generate = () => {
  model.value = generatePassword();
  toast.showToastSuccess({
    summary: "Contraseña generada",
    detail: "Cumple todos los requisitos. Cópiala para compartirla.",
  });
};

const copy = async () => {
  if (!model.value) return;
  try {
    await navigator.clipboard.writeText(model.value);
    toast.showToastSuccess({ detail: "Contraseña copiada" });
  } catch {
    toast.showToastError({ detail: "No se pudo copiar la contraseña" });
  }
};

/** Misma política que el cambio de contraseña; la validación real la hacen el schema y la API. */
const requirements = computed(() => passwordRequirements(model.value ?? ""));
</script>

<template>
  <div class="flex flex-col gap-2.5">
    <InputPasswordCore
      v-model="model"
      :label="label"
      :placeholder="placeholder"
      :invalid="invalid"
      :message-error="messageError"
      toggle-mask
      :feedback="false"
    />

    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <ul v-if="model" class="flex flex-wrap gap-x-4 gap-y-1" aria-label="Requisitos">
        <li
          v-for="req in requirements"
          :key="req.label"
          class="flex items-center gap-1.5 text-adm-xs transition-colors"
          :class="req.ok ? 'text-success-DEFAULT' : 'text-secondary-400'"
        >
          <HeroCore :path="req.ok ? mdiCheckCircle : mdiCircleOutline" class="size-3.5 shrink-0" />
          {{ req.label }}
        </li>
      </ul>

      <div class="ml-auto flex gap-1.5">
        <ButtonCore
          class="!w-auto"
          type="button"
          size="small"
          text
          label="Generar"
          @click="generate"
        >
          <template #icon><HeroCore :path="mdiAutorenew" class="size-4" /></template>
        </ButtonCore>
        <ButtonCore
          class="!w-auto"
          type="button"
          size="small"
          text
          label="Copiar"
          :disabled="!model"
          @click="copy"
        >
          <template #icon><HeroCore :path="mdiContentCopy" class="size-4" /></template>
        </ButtonCore>
      </div>
    </div>
  </div>
</template>
