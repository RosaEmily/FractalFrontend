<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { InputOtp } from "primevue";
import LabelCore from "../../label/index.vue";
import MessageCore from "../../message/index.vue";

/**
 * Código de un solo uso en casillas separadas (PrimeVue InputOtp). Acepta
 * pegar el código completo y avisa con `complete` en cuanto se llena la
 * última casilla, para que el padre lo envíe sin pedir otro clic.
 */
const props = withDefaults(
  defineProps<{
    length?: number;
    label?: string | null;
    required?: boolean;
    disabled?: boolean;
    autofocus?: boolean;
    invalid?: boolean;
    messageError?: string | null;
  }>(),
  { length: 6 },
);

const emit = defineEmits<{ complete: [code: string] }>();

const model = defineModel<string>({ default: "" });

const uid = useId();
const errorId = `${uid}-error`;
const root = useTemplateRef<HTMLElement>("root");

const isComplete = computed(() => model.value.length === props.length);

// Un código completo (tecleado o pegado) se entrega una sola vez.
watch(isComplete, (done) => {
  if (done && !props.disabled) emit("complete", model.value);
});

const focusFirst = () =>
  root.value?.querySelector<HTMLInputElement>("input")?.focus();

const focusLast = () => {
  const inputs = root.value?.querySelectorAll<HTMLInputElement>("input");
  if (!inputs?.length) return;
  inputs[Math.min(model.value.length, inputs.length - 1)]?.focus();
};

// Al vaciarse (código nuevo reenviado, intento fallido) el foco vuelve a la primera casilla.
watch(
  () => model.value,
  (value, before) => {
    if (props.autofocus && !value && before) nextTick(focusFirst);
  },
);

// Al reactivarse (terminó un envío fallido) el foco vuelve a la última casilla usada, sin reenviar.
watch(
  () => props.disabled,
  (now, before) => {
    if (props.autofocus && before && !now) nextTick(focusLast);
  },
);

/**
 * Pegado tolerante: «123 456» o «123-456» valen. PrimeVue rechaza el pegado
 * completo si hay algo que no sea dígito, así que se limpia antes.
 */
function onPaste(event: ClipboardEvent) {
  if (props.disabled) return;
  const digits = (event.clipboardData?.getData("text") ?? "").replace(
    /\D/g,
    "",
  );
  if (!digits) return;
  event.preventDefault();
  event.stopPropagation();
  model.value = digits.slice(0, props.length);
}

onMounted(() => {
  if (props.autofocus) focusFirst();
});

defineExpose({ focus: focusFirst });
</script>

<template>
  <div ref="root" @paste.capture="onPaste">
    <LabelCore v-if="label" :text="label" :required="required" />
    <InputOtp
      v-model="model"
      :length="length"
      integer-only
      size="large"
      :disabled="disabled"
      :invalid="invalid || !!messageError"
      role="group"
      :aria-label="label ?? 'Código de verificación'"
      class="adm-otp-boxes"
      :aria-describedby="messageError ? errorId : undefined"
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
