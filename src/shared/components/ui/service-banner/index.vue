<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useOnline } from "@/shared/composables/useOnline";
import { useServiceStatus } from "@/shared/composables/useServiceStatus";

/*
 * Aviso de que la API no responde. Flota abajo y no bloquea: no tapa la
 * navegación ni desplaza el contenido. Al volver la API confirma y se va.
 */
const online = useOnline();
const { degraded, restored, retrying, secondsLeft, canRetry, retry, pageStates } = useServiceStatus();

const dismissed = ref(false);
watch(degraded, (value) => {
  if (!value) dismissed.value = false;
});

const visible = computed(
  () => online.value && !dismissed.value && (restored.value || (degraded.value && !pageStates.value)),
);
const detail = computed(() => {
  if (retrying.value) return "Reconectando…";
  if (secondsLeft.value) return `Reintentamos en ${secondsLeft.value} s.`;
  return "Parte de la información puede no mostrarse.";
});
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out motion-reduce:transition-none"
    enter-from-class="translate-y-3 opacity-0"
    leave-active-class="transition duration-150 ease-in motion-reduce:transition-none"
    leave-to-class="translate-y-3 opacity-0"
  >
    <div
      v-if="visible"
      class="fixed inset-x-4 bottom-4 z-[1900] mx-auto flex min-h-15 max-w-md items-center gap-3 rounded-2xl bg-secondary-900 py-2 pr-2 pl-4 text-white shadow-lg"
      role="status"
    >
      <span
        class="size-2 shrink-0 rounded-full"
        :class="degraded ? 'animate-pulse bg-primary-400 motion-reduce:animate-none' : 'bg-success-DEFAULT'"
        aria-hidden="true"
      />
      <div class="min-w-0 flex-1">
        <p class="font-body text-small font-semibold">{{ degraded ? "Problemas para conectar" : "Conexión restablecida" }}</p>
        <!-- La cuenta regresiva no se anuncia cada segundo a lectores de pantalla. -->
        <p v-if="degraded" class="font-body text-caption text-white/70" aria-live="off">{{ detail }}</p>
      </div>
      <template v-if="degraded">
        <button
          v-if="canRetry"
          type="button"
          class="min-h-11 shrink-0 cursor-pointer rounded-full px-4 font-body text-small font-semibold text-primary-300 transition-colors hover:bg-white/10 disabled:opacity-50"
          :disabled="retrying"
          @click="retry"
        >
          Reintentar
        </button>
        <button
          type="button"
          class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Cerrar aviso"
          @click="dismissed = true"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        </button>
      </template>
    </div>
  </Transition>
</template>
