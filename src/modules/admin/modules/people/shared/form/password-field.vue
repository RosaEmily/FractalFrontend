<script setup lang="ts">
import { InputPasswordCore, ButtonCore } from "@/shared/components";
import { generatePassword } from "@/shared/utils/password-schema";
import { useToastStore } from "@/shared/stores/useToastStore";

/** Contraseña con "Generar" y "Copiar": la temporal se comparte con la persona. */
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
</script>

<template>
  <div>
    <InputPasswordCore
      v-model="model"
      :label="label"
      :placeholder="placeholder"
      :invalid="invalid"
      :message-error="messageError"
    />
    <div class="mt-1.5 flex gap-2">
      <ButtonCore
        class="!w-auto"
        type="button"
        severity="secondary"
        outlined
        label="Generar"
        @click="generate"
      />
      <ButtonCore
        class="!w-auto"
        type="button"
        severity="secondary"
        outlined
        label="Copiar"
        :disabled="!model"
        @click="copy"
      />
    </div>
  </div>
</template>
