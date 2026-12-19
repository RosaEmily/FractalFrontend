<script setup lang="ts">
import { computed } from "vue";
import { useOnline } from "@/shared/composables/useOnline";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";

/*
 * Estado vacío o de error de un paso: icono, mensaje y, si aplica, la acción
 * para salir de ahí. Una sola pieza para que ningún paso se quede en blanco.
 */
const props = withDefaults(
  defineProps<{
    tone?: "error" | "empty";
    title: string;
    text?: string;
    action?: string;
    compact?: boolean;
  }>(),
  { tone: "error", text: "", action: "", compact: false },
);

defineEmits<{ action: [] }>();

/*
 * Sin señal el mensaje cambia: "revisa tu conexión" es lo que el usuario puede
 * resolver; un error genérico lo dejaría sin saber qué hacer.
 */
const online = useOnline();
const offline = computed(() => props.tone === "error" && !online.value);
</script>

<template>
  <div
    class="flex flex-col items-center text-center"
    :class="compact ? 'gap-2 py-2' : 'gap-3 rounded-adm-lg border border-line bg-surface-paper px-6 py-10'"
    :role="tone === 'error' ? 'alert' : 'status'"
  >
    <span
      class="grid place-items-center rounded-pill"
      :class="[
        compact ? 'size-10' : 'size-14',
        tone === 'error' ? (offline ? 'bg-accent-soft text-primary-500' : 'bg-danger-soft text-danger-DEFAULT') : 'bg-accent-soft text-primary-500',
      ]"
    >
      <svg :width="compact ? 20 : 26" :height="compact ? 20 : 26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <template v-if="offline">
          <path d="M2 8.8a15 15 0 0 1 4-2.4M22 8.8a15 15 0 0 0-8.5-3.7M5.5 12.6a10 10 0 0 1 3-1.8M18.5 12.6a10 10 0 0 0-4.3-2.2M9 16.4a5 5 0 0 1 6 0M12 20h.01M3 3l18 18" />
        </template>
        <template v-else-if="tone === 'error'">
          <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" />
          <path d="M12 10v4.5M12 17.4v.1" />
        </template>
        <template v-else>
          <rect x="3" y="6" width="18" height="13" rx="2.5" />
          <path d="M3 10h18M7 15h3" />
        </template>
      </svg>
    </span>
    <p class="font-display font-bold text-secondary-900" :class="compact ? 'text-small' : 'text-lg'">{{ offline ? "Sin conexión a internet" : title }}</p>
    <p v-if="offline || text" class="max-w-80 text-small leading-relaxed text-secondary-500">
      {{ offline ? "Revisa tu Wi-Fi o datos móviles. Tu carrito está guardado y reintentaremos al volver la señal." : text }}
    </p>
    <LandingButton v-if="action" variant="secondary" size="sm" :arrow="false" class="mt-1" @click="$emit('action')">
      {{ action }}
    </LandingButton>
  </div>
</template>
