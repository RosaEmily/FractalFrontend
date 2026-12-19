<script setup lang="ts">
import { useOnline } from "@/shared/composables/useOnline";

/*
 * Aviso global de falta de conexión. Va fijo arriba y por encima del resto,
 * así cualquier pantalla (landing, aula, admin, checkout) lo muestra igual y
 * desaparece solo al volver la señal.
 */
const online = useOnline();
</script>

<template>
  <Transition name="offline">
    <div
      v-if="!online"
      class="fixed inset-x-0 top-0 z-[2000] flex items-center justify-center gap-2 bg-secondary-900 px-4 py-2 text-center text-small font-medium text-white"
      role="status"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M2 8.8a15 15 0 0 1 4-2.4M22 8.8a15 15 0 0 0-8.5-3.7M5.5 12.6a10 10 0 0 1 3-1.8M18.5 12.6a10 10 0 0 0-4.3-2.2M9 16.4a5 5 0 0 1 6 0M12 20h.01M3 3l18 18" />
      </svg>
      Sin conexión a internet. Reintentaremos al volver la señal.
    </div>
  </Transition>
</template>

<style scoped>
.offline-enter-active,
.offline-leave-active { transition: transform 0.2s ease, opacity 0.2s ease; }
.offline-enter-from,
.offline-leave-to { transform: translateY(-100%); opacity: 0; }
</style>
