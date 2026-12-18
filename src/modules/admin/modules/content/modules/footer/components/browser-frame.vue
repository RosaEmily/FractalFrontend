<script setup lang="ts">
import type { ViewId } from "../utils/footer-zones";

/** Marco tipo navegador: deja claro que lo de adentro es la web publicada. */
defineProps<{ view: ViewId }>();
</script>

<template>
  <div
    class="rounded-adm-md border border-line bg-white shadow-sm overflow-hidden"
  >
    <div
      class="flex items-center gap-3 px-4 py-2.5 border-b border-line bg-secondary-50"
    >
      <span class="flex gap-1.5" aria-hidden="true">
        <span class="size-2.5 rounded-full bg-secondary-300" />
        <span class="size-2.5 rounded-full bg-secondary-300" />
        <span class="size-2.5 rounded-full bg-secondary-300" />
      </span>
      <span
        class="flex-1 max-w-xs truncate rounded-full bg-white border border-line px-3 py-0.5 text-adm-xs text-secondary-500"
      >
        {{
          view === "footer"
            ? "Todas las páginas · pie"
            : view === "contact"
              ? "/contact"
              : "/contact · formulario"
        }}
      </span>
      <span class="ml-auto text-adm-xs text-secondary-400 hidden sm:inline"
        >Vista previa en vivo</span
      >
    </div>
    <div class="p-3 bg-secondary-50/60">
      <slot />
    </div>
  </div>
</template>
