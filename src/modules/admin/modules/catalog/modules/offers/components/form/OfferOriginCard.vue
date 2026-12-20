<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiImageOutline } from "@mdi/js";
/** Tarjeta con la imagen, el nombre y el detalle del origen del programa. */
defineProps<{ image: string | null; name: string; detail: string }>();
</script>

<template>
  <div
    class="flex items-center gap-3 rounded-adm-sm border border-line bg-admin-bg px-3.5 py-2.5"
  >
    <img
      v-if="image"
      :src="image"
      alt=""
      class="h-9 w-13 shrink-0 rounded-md bg-line object-cover"
    />
    <span
      v-else
      class="grid h-9 w-13 shrink-0 place-items-center rounded-md bg-line text-secondary-400"
    >
      <HeroCore :path="mdiImageOutline" class="size-4.5" />
    </span>
    <div class="min-w-0 flex-1">
      <p class="truncate text-adm-base font-bold text-secondary-900">
        {{ name }}
      </p>
      <p class="text-adm-sm text-secondary-400">{{ detail }}</p>
    </div>
  </div>
</template>
