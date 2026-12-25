<script lang="ts" setup>
import LoginBrandPanel from "./LoginBrandPanel.vue";
import type { LoginVariant } from "../constants/login";

/**
 * Marco común de las pantallas de acceso (login, paso 2, olvidé y restablecer
 * contraseña): franja de seguridad, panel de marca y, a la derecha, el
 * contenido que cada pantalla pone en el slot.
 */
defineProps<{ variant: LoginVariant }>();
</script>

<template>
  <!-- En escritorio la pantalla mide lo que la ventana: solo el formulario hace scroll -->
  <div class="min-h-dvh lg:h-dvh flex flex-col bg-admin-bg">
    <!-- Franja de seguridad: el diseño la usa para dar contexto de acceso -->
    <div
      class="bg-secondary-900 text-white px-7 py-2 flex items-center justify-between font-mono text-adm-xs tracking-[0.08em]"
    >
      <span class="inline-flex items-center gap-2">
        <span class="size-1.5 rounded-pill bg-success-DEFAULT" />
        CONEXIÓN SEGURA · HTTPS
      </span>
      <span class="text-white/70">UTC-5 / LIMA</span>
    </div>

    <div
      class="flex-1 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[minmax(0,1fr)] min-h-0"
    >
      <LoginBrandPanel :variant="variant" />
      <main
        class="bg-surface-paper px-6 py-12 sm:px-16 flex flex-col lg:overflow-y-auto"
      >
        <div class="w-full max-w-105 mx-auto my-auto">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
