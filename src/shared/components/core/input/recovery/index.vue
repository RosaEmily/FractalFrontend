<script setup lang="ts">
import { nextTick, onMounted, useId, useTemplateRef, watch } from "vue";
import { InputMask } from "primevue";
import LabelCore from "../../label/index.vue";
import MessageCore from "../../message/index.vue";

/**
 * Código de recuperación con su formato fijo (`XXXXX-XXXXX`, letras y números).
 * La máscara pone el guion sola, impide teclear de más y avisa con `complete`
 * al llenarse, para enviar sin otro clic.
 */
const props = defineProps<{
  label?: string | null;
  required?: boolean;
  disabled?: boolean;
  autofocus?: boolean;
  invalid?: boolean;
  messageError?: string | null;
}>();

const emit = defineEmits<{ complete: [code: string] }>();

const model = defineModel<string>({ default: "" });

const uid = useId();
const errorId = `${uid}-error`;
const root = useTemplateRef<HTMLElement>("root");

onMounted(() => {
  if (props.autofocus) root.value?.querySelector("input")?.focus();
});

// Al reactivarse (terminó un envío fallido) el foco vuelve al campo, sin reenviar.
watch(
  () => props.disabled,
  (now, before) => {
    if (props.autofocus && before && !now)
      nextTick(() => root.value?.querySelector("input")?.focus());
  },
);

const onComplete = () => {
  if (!props.disabled) emit("complete", model.value);
};
</script>

<template>
  <div ref="root">
    <LabelCore
      v-if="label"
      :text="label"
      :html-for="uid"
      :required="required"
    />
    <InputMask
      v-model="model"
      mask="*****-*****"
      slot-char="•"
      :auto-clear="false"
      :disabled="disabled"
      :invalid="invalid || !!messageError"
      :input-id="uid"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      class="adm-recovery-input"
      :aria-describedby="messageError ? errorId : undefined"
      @complete="onComplete"
    />
    <MessageCore
      v-if="messageError"
      :id="errorId"
      :text="messageError"
      severity="error"
      variant="simple"
    />
  </div>
</template>
