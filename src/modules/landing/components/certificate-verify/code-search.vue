<script setup lang="ts">
/** Buscador de código: permite verificar otro certificado sin el QR. */
import { ref } from "vue";
import { useRouter } from "vue-router";
import { mdiMagnify } from "@mdi/js";
import { HeroCore } from "@/shared/components";

const props = defineProps<{ initial?: string }>();
const router = useRouter();
const value = ref(props.initial ?? "");

const submit = () => {
  const code = value.value.trim().toUpperCase();
  if (code) router.push({ name: "certificate-verify", params: { code } });
};
</script>

<template>
  <form class="flex flex-col gap-3 sm:flex-row" @submit.prevent="submit">
    <label class="sr-only" for="verify-code">Código del certificado</label>
    <input
      id="verify-code"
      v-model="value"
      type="text"
      autocomplete="off"
      maxlength="40"
      placeholder="Ej. FRAC-2026-00001"
      class="min-w-0 flex-1 rounded-md border border-line bg-surface-paper px-4 py-3 font-mono text-adm-base uppercase text-secondary-900 outline-none transition-colors placeholder:normal-case placeholder:text-secondary-400 focus:border-primary-500"
    />
    <button
      type="submit"
      :disabled="!value.trim()"
      class="inline-flex items-center justify-center gap-2 rounded-md bg-primary-500 px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <HeroCore :path="mdiMagnify" size="18" />
      Verificar
    </button>
  </form>
</template>
