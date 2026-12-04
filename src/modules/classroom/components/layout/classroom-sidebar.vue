<script setup lang="ts">
import { RouterLink } from "vue-router";
import { HeroCore, ImageCore } from "@/shared/components";
import Logo from "@/assets/fractal.png";
import { mdiWhatsapp } from "@mdi/js";
import NavClassroom from "../nav-classroom.vue";
import { CLASSROOM_SUPPORT } from "../../constants/labels";
import type { ClassroomMenuItem } from "../../constants/menu";

defineProps<{
  menu: ClassroomMenuItem[];
  badges: Record<string, number>;
}>();
</script>

<template>
  <!--
    Sidebar: el logo vive acá, no en la topbar. Fondo `paper` (blanco) para
    separarlo del lienzo cream de la página.
  -->
  <aside
    class="hidden lg:flex w-62 shrink-0 flex-col bg-surface-paper border-r border-line"
  >
    <div class="px-5 pt-6 pb-4">
      <!--
        El diseño (`V3Logo`) no lo envuelve en nada: es un mockup de UNA
        pantalla, sin landing a la que volver. Acá sí hay una, y el logo es
        el gesto estándar para llegar a ella desde cualquier zona logueada.
      -->
      <RouterLink :to="{ name: 'home' }" aria-label="Fractal Studio — ir al inicio">
        <ImageCore image-class="h-8" :src="Logo" />
      </RouterLink>
    </div>

    <div class="flex-1 overflow-y-auto px-3">
      <NavClassroom :items="menu" :badges="badges" />
    </div>

    <!-- Soporte: cierra el sidebar y da salida cuando algo no cuadra -->
    <div class="m-3.5 p-4 rounded-adm-lg bg-surface-cream border border-line">
      <span
        class="font-mono text-adm-xs text-secondary-400 tracking-[0.08em] uppercase block"
      >
        {{ CLASSROOM_SUPPORT.eyebrow }}
      </span>
      <p class="text-adm-sm text-secondary-500 leading-relaxed mt-2 mb-3">
        {{ CLASSROOM_SUPPORT.question }}
      </p>
      <a
        :href="CLASSROOM_SUPPORT.href"
        target="_blank"
        rel="noopener"
        class="inline-flex items-center gap-1.5 text-adm-sm font-semibold text-primary-600"
      >
        <HeroCore :path="mdiWhatsapp" class="size-4 text-success-DEFAULT" />
        {{ CLASSROOM_SUPPORT.action }}
      </a>
    </div>
  </aside>
</template>
