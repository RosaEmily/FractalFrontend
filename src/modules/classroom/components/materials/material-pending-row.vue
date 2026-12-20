<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiClose } from "@mdi/js";
import { AulaPill } from "../ui";
import { formatBytes } from "../../utils/format";

defineProps<{ file: File; uploading: boolean }>();
defineEmits<{ remove: [] }>();

const extensionOf = (name: string) => name.split(".").pop()?.slice(0, 4) ?? "";
</script>

<template>
  <!-- Por subir: todavía no están en el servidor; se pueden quitar. -->
  <div
    class="flex items-center gap-3 px-3.5 py-3 mx-2 mb-2 rounded-adm-md bg-surface-paper border border-dashed border-primary-500/40"
  >
    <span
      class="size-9 shrink-0 grid place-items-center rounded-adm-sm bg-accent-soft border border-line font-mono text-[0.563rem] font-bold text-primary-600 uppercase"
    >
      {{ extensionOf(file.name) }}
    </span>
    <div class="flex-1 min-w-0">
      <p class="text-adm-base font-semibold text-secondary-900 truncate">
        {{ file.name }}
      </p>
      <p class="font-mono text-adm-xs text-secondary-400 truncate mt-0.5">
        {{ formatBytes(file.size) }}
      </p>
    </div>
    <AulaPill tone="accent" size="sm">Por subir</AulaPill>
    <button
      type="button"
      class="cursor-pointer shrink-0 text-secondary-400 hover:text-danger-DEFAULT disabled:opacity-40"
      aria-label="Quitar archivo"
      :disabled="uploading"
      @click="$emit('remove')"
    >
      <HeroCore :path="mdiClose" class="size-4" />
    </button>
  </div>
</template>
