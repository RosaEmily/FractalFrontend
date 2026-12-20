<script setup lang="ts">
import { useSiteContact } from "../../composables/useSiteContact";

const { phone, email, telHref, mailHref, topStripText } = useSiteContact();

/** Texto por defecto mientras el panel no configure uno. */
const DEFAULT_TEXT = "AUTODESK AUTHORIZED TRAINING CENTER · PERÚ";
</script>

<template>
  <div
    class="bg-surface-cream border-b border-line px-6 md:px-8 lg:px-16 py-2.5 hidden md:flex flex-wrap gap-x-6 gap-y-1 justify-between items-center font-mono text-caption tracking-[0.06em] text-secondary-900"
  >
    <span class="flex items-center gap-2.5">
      <span class="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse-dot" />
      {{ topStripText ?? DEFAULT_TEXT }}
    </span>
    <span class="flex flex-wrap gap-x-6 gap-y-1 opacity-70">
      <a
        v-if="phone && telHref"
        :href="telHref"
        class="inline-flex items-center gap-1.5 hover:opacity-70 transition-opacity"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M3 4L7 4L9 9L7 11C8 14 10 16 13 17L15 15L20 17L20 21C20 21 19 21 18 21C10 21 3 14 3 6C3 5 3 4 3 4Z"
          />
        </svg>
        {{ phone }}
      </a>
      <a
        v-if="email && mailHref"
        :href="mailHref"
        class="hidden lg:inline-flex items-center gap-1.5 hover:opacity-70 transition-opacity"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M2 7L12 13L22 7" />
        </svg>
        {{ email }}
      </a>
    </span>
  </div>
</template>
