<script setup lang="ts">
/** Código del correo en seis casillas: escribir, pegar, borrar y flechas. */
import { computed, nextTick, onMounted, useTemplateRef, watch } from "vue";

const LENGTH = 6;

const props = defineProps<{ disabled?: boolean; invalid?: boolean }>();
const emit = defineEmits<{ complete: [] }>();
const model = defineModel<string>({ default: "" });

const root = useTemplateRef<HTMLElement>("root");
const inputs = () => Array.from(root.value?.querySelectorAll("input") ?? []);
const digits = computed(() => Array.from({ length: LENGTH }, (_, i) => model.value[i] ?? ""));

const focusAt = (index: number) => inputs()[Math.max(0, Math.min(index, LENGTH - 1))]?.focus();

const fill = (value: string) => {
  model.value = value.slice(0, LENGTH);
  nextTick(() => focusAt(model.value.length));
};

const onInput = (event: Event, index: number) => {
  const input = event.target as HTMLInputElement;
  const typed = input.value.replace(/\D/g, "");
  // Autorrelleno del sistema: llega el código entero en una casilla.
  if (typed.length > 2) return fill(typed);
  input.value = typed.slice(-1);
  const next = [...digits.value];
  next[index] = input.value;
  model.value = next.join("");
  if (input.value) focusAt(index + 1);
};

const onPaste = (event: ClipboardEvent) => {
  const pasted = (event.clipboardData?.getData("text") ?? "").replace(/\D/g, "");
  if (!pasted || props.disabled) return;
  event.preventDefault();
  fill(pasted);
};

const onKeydown = (event: KeyboardEvent, index: number) => {
  if (event.key === "Backspace" && !digits.value[index] && index) {
    event.preventDefault();
    model.value = model.value.slice(0, index - 1);
    focusAt(index - 1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    focusAt(index - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    focusAt(index + 1);
  }
};

// Un código completo se entrega una sola vez.
watch(
  () => model.value.length === LENGTH,
  (done) => done && !props.disabled && emit("complete"),
);
// Al vaciarse (código nuevo o intento fallido) el foco vuelve a la primera casilla.
watch(model, (value, before) => {
  if (!value && before) nextTick(() => focusAt(0));
});
watch(
  () => props.disabled,
  (now, before) => {
    if (before && !now) nextTick(() => focusAt(model.value.length));
  },
);

onMounted(() => focusAt(0));
</script>

<template>
  <fieldset ref="root" class="acc-otp" data-f="code" @paste="onPaste">
    <legend>Código de verificación</legend>
    <div>
      <input
        v-for="(digit, index) in digits"
        :key="index"
        class="p-inputtext"
        :class="{ 'p-invalid': invalid }"
        :value="digit"
        inputmode="numeric"
        :autocomplete="index ? 'off' : 'one-time-code'"
        :disabled="disabled"
        :aria-label="`Dígito ${index + 1} de ${LENGTH}`"
        :aria-invalid="invalid"
        @input="onInput($event, index)"
        @keydown="onKeydown($event, index)"
        @focus="($event.target as HTMLInputElement).select()"
      />
    </div>
  </fieldset>
</template>
