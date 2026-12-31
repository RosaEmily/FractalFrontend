<script setup lang="ts">
/** Campo de correo o contraseña con icono, ojo y error. */
import { computed, ref } from "vue";
import AuthIcon from "./AuthIcon.vue";
import AuthFieldError from "./AuthFieldError.vue";

const props = defineProps<{
  name: string;
  label: string;
  type?: "text" | "password";
  placeholder?: string;
  autocomplete?: string;
  inputmode?: "email";
  error?: string;
  /** Marca el campo sin mensaje propio (credenciales erradas). */
  invalid?: boolean;
}>();

const model = defineModel<string>({ default: "" });
const shown = ref(false);
const isPassword = computed(() => props.type === "password");
const bad = computed(() => props.invalid || !!props.error);
</script>

<template>
  <div class="landing-field" :data-f="name">
    <label :for="`f-${name}`" class="flex items-baseline gap-1.5 mb-1.5 text-adm-base font-semibold text-secondary-900">{{ label }}</label>
    <div class="acc-input">
      <AuthIcon :name="isPassword ? 'lock' : 'mail'" class="lead" />
      <input
        :id="`f-${name}`"
        v-model="model"
        :name="name"
        :type="isPassword && !shown ? 'password' : 'text'"
        class="p-inputtext p-component p-inputtext-sm w-full"
        :class="{ 'p-invalid': bad }"
        :placeholder="placeholder"
        :autocomplete="autocomplete ?? 'off'"
        :inputmode="inputmode"
        autocapitalize="off"
        spellcheck="false"
        required
        :aria-invalid="bad"
        :aria-describedby="error ? `e-${name}` : undefined"
      />
      <button
        v-if="isPassword"
        type="button"
        class="acc-eyebtn"
        :aria-label="shown ? 'Ocultar contraseña' : 'Mostrar contraseña'"
        :aria-pressed="shown"
        @click="shown = !shown"
      >
        <AuthIcon :key="String(shown)" :name="shown ? 'off' : 'eye'" />
      </button>
    </div>
    <slot />
    <AuthFieldError v-if="error" :id="`e-${name}`" :text="error" />
  </div>
</template>
