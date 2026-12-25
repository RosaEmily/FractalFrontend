<script lang="ts" setup>
import { HeroCore, ImageCore } from "@/shared/components";
import {
  mdiShieldCheckOutline,
  mdiClipboardTextClockOutline,
  mdiDevices,
} from "@mdi/js";
import Logo from "@/assets/fractal.png";
import type { LoginVariant } from "../constants/login";

defineProps<{ variant: LoginVariant }>();

/** Iconos de las capacidades del panel, en el orden de `features`. */
const FEATURE_ICONS = [
  mdiShieldCheckOutline,
  mdiClipboardTextClockOutline,
  mdiDevices,
];
</script>

<template>
  <!-- ── Panel de marca ─────────────────────────────────────────── -->
  <aside
    class="hidden lg:flex relative overflow-hidden bg-admin-pane border-r border-line px-14 pt-14 pb-10 short:pt-8 short:pb-5 flex-col"
  >
    <!-- retícula tipo plano, marca de la casa -->
    <div class="pointer-events-none absolute inset-0 opacity-50 login-grid" />

    <RouterLink
      :to="{ name: 'home' }"
      class="relative inline-flex w-fit rounded-adm-sm"
      aria-label="Ir a la página principal de Fractal Studio"
    >
      <ImageCore image-class="h-10" :src="Logo" />
    </RouterLink>

    <div class="relative mt-auto max-w-120">
      <span class="font-mono text-adm-xs text-secondary-500 tracking-[0.08em]">
        {{ variant.eyebrow }}
      </span>
      <h1
        class="font-display text-5xl font-bold leading-none tracking-tight mt-3.5 mb-btn-x-sm short:text-4xl short:mt-2 text-secondary-900"
      >
        {{ variant.headline }}
      </h1>
      <p class="text-[0.938rem] leading-relaxed text-secondary-500 mb-8 short:mb-4">
        {{ variant.intro }}
      </p>

      <!-- El panel lista capacidades; el aula, las cifras de la academia -->
      <ul
        v-if="variant.features"
        class="flex flex-col gap-2.5 short:gap-1.5 tiny:hidden"
      >
        <li
          v-for="(feature, index) in variant.features"
          :key="feature"
          class="flex items-center gap-3 text-adm-base text-secondary-900"
        >
          <span
            class="size-7 shrink-0 rounded-adm-sm bg-accent-soft text-primary-500 inline-flex items-center justify-center"
          >
            <HeroCore :path="FEATURE_ICONS[index]" class="size-3.5" />
          </span>
          {{ feature }}
        </li>
      </ul>

      <div v-else-if="variant.stats" class="flex gap-8 tiny:hidden">
        <div v-for="stat in variant.stats" :key="stat.label">
          <div
            class="font-display text-3xl font-extrabold tracking-tight text-secondary-900"
          >
            {{ stat.value }}
          </div>
          <div
            class="font-mono text-adm-xs text-secondary-400 tracking-[0.06em] uppercase mt-0.5"
          >
            {{ stat.label }}
          </div>
        </div>
      </div>
    </div>

    <div
      class="relative mt-10 pt-btn-x short:mt-4 short:pt-3 border-t border-line flex justify-between items-center font-mono text-adm-xs text-secondary-400 tracking-[0.06em]"
    >
      <span>© {{ new Date().getFullYear() }} FRACTAL STUDIO S.A.C.</span>
    </div>
  </aside>
</template>

<style scoped src="./LoginBrandPanel.css"></style>
