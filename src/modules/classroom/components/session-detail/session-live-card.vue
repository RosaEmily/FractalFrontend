<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { safeWebUrl } from "@/shared/utils/safe-url";
import { mdiVideoOutline, mdiContentCopy } from "@mdi/js";
import { AulaCard } from "../ui";

/** Clase en vivo: el enlace es lo único que el alumno viene a buscar. */
defineProps<{ meetLink?: string | null }>();
const emit = defineEmits<{ (e: "copy"): void }>();
</script>

<template>
  <AulaCard tone="ink" class="mb-5">
    <span
      class="font-mono text-adm-xs text-white/60 tracking-[0.08em] uppercase"
    >
      Clase en vivo
    </span>
    <p class="text-adm-base text-white/70 mt-2 mb-4">
      La tolerancia de ingreso es de 10 minutos. Después de ese margen el
      docente puede marcarte tardanza.
    </p>
    <div class="flex flex-wrap gap-2">
      <a
        :href="safeWebUrl(meetLink) ?? undefined"
        target="_blank"
        rel="noopener noreferrer"
        class="v3-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-primary-500 text-white text-adm-base font-semibold"
      >
        <HeroCore :path="mdiVideoOutline" class="size-4" />
        Entrar a la videollamada
      </a>
      <button
        type="button"
        class="v3-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-pill border border-white/25 text-white text-adm-base cursor-pointer"
        @click="emit('copy')"
      >
        <HeroCore :path="mdiContentCopy" class="size-4" />
        Copiar enlace
      </button>
    </div>
  </AulaCard>
</template>
