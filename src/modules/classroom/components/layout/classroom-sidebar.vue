<script setup lang="ts">
import { RouterLink } from "vue-router";
import { HeroCore, ImageCore } from "@/shared/components";
import Logo from "@/assets/fractal.png";
import {
  mdiChevronDoubleLeft,
  mdiChevronDoubleRight,
  mdiWhatsapp,
} from "@mdi/js";
import NavClassroom from "../nav-classroom.vue";
import { CLASSROOM_SUPPORT } from "../../constants/labels";
import type { ClassroomMenuItem } from "../../constants/menu";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import { useSidebarCollapsed } from "../../composables/useSidebarCollapsed";

defineProps<{
  menu: ClassroomMenuItem[];
  badges: Record<string, number>;
}>();

const { collapsed, toggle } = useSidebarCollapsed();
const { advisorHref } = useSiteContact();
</script>

<template>
  <!--
    Sidebar: el logo vive acá, no en la topbar. Fondo `paper` (blanco) para
    separarlo del lienzo cream de la página. Se puede plegar a un rail de solo
    iconos; la elección se recuerda.
  -->
  <aside
    class="adm-sidebar hidden shrink-0 flex-col border-r border-line bg-surface-paper lg:flex"
    :class="collapsed ? 'w-19' : 'w-62'"
  >
    <div class="flex pt-6 pb-4 pl-6">
      <RouterLink
        :to="{ name: 'home' }"
        aria-label="Fractal Studio — ir al inicio"
      >
        <!-- Plegado: el recorte se cierra sobre el isotipo (parte izquierda del logo) -->
        <span
          class="block h-8 overflow-hidden transition-[max-width] duration-300 ease-out motion-reduce:transition-none"
          :class="collapsed ? 'max-w-7' : 'max-w-40'"
        >
          <ImageCore image-class="h-8 max-w-none" :src="Logo" />
        </span>
      </RouterLink>
    </div>

    <div class="flex-1 overflow-y-auto overflow-x-hidden px-3">
      <NavClassroom :items="menu" :badges="badges" :collapsed="collapsed" />
    </div>

    <div class="flex flex-col gap-2.5 p-3">
      <!-- Soporte -->
      <a
        v-if="collapsed"
        :href="advisorHref()"
        target="_blank"
        rel="noopener noreferrer"
        class="adm-fade-in mx-auto inline-flex size-10 items-center justify-center rounded-adm-sm bg-success-soft text-success-DEFAULT transition-colors hover:bg-success-DEFAULT hover:text-white"
        v-tooltip.right="CLASSROOM_SUPPORT.action"
        :aria-label="CLASSROOM_SUPPORT.action"
      >
        <HeroCore :path="mdiWhatsapp" class="size-5" />
      </a>
      <div
        v-else
        class="adm-fade-in flex flex-col gap-3 rounded-adm-lg border border-line bg-surface-cream p-3.5"
      >
        <div class="flex items-start gap-3">
          <span
            class="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-DEFAULT"
          >
            <HeroCore :path="mdiWhatsapp" class="size-5" />
          </span>
          <div class="min-w-0">
            <p class="text-adm-sm font-semibold text-secondary-900">
              ¿Necesitas ayuda?
            </p>
            <p class="mt-0.5 text-adm-xs leading-relaxed text-secondary-500">
              {{ CLASSROOM_SUPPORT.question }}
            </p>
          </div>
        </div>
        <a
          :href="advisorHref()"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center rounded-pill border border-line bg-surface-paper px-3 py-2 text-adm-sm font-semibold text-secondary-900 transition-colors hover:border-success-DEFAULT hover:text-success-DEFAULT"
        >
          {{ CLASSROOM_SUPPORT.action }}
        </a>
      </div>

      <!-- Plegar / expandir -->
      <button
        type="button"
        class="adm-nav-item flex cursor-pointer items-center rounded-adm-sm text-adm-sm text-secondary-500 transition-colors hover:text-secondary-900"
        :class="
          collapsed ? 'size-10 justify-center self-center' : 'gap-3 px-3.5 py-2'
        "
        v-tooltip.right="collapsed ? 'Expandir menú' : undefined"
        :aria-label="collapsed ? 'Expandir menú' : 'Contraer menú'"
        :aria-expanded="!collapsed"
        @click="toggle"
      >
        <HeroCore
          :path="collapsed ? mdiChevronDoubleRight : mdiChevronDoubleLeft"
          class="size-4 shrink-0"
        />
        <span v-if="!collapsed" class="adm-fade-in whitespace-nowrap"
          >Contraer menú</span
        >
      </button>
    </div>
  </aside>
</template>
