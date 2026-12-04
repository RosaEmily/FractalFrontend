<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiCheckCircleOutline, mdiCloseCircleOutline } from "@mdi/js";
import { AulaCard, AulaPill } from "../ui";

defineProps<{
  requirements: { label: string; ok: boolean; detail?: string }[];
}>();
</script>

<template>
  <!-- Requisitos: se calculan en el servidor, la vista solo los muestra -->
  <AulaCard>
    <span
      class="block font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
    >
      Requisitos para cerrar el acta
    </span>
    <ul class="mt-3">
      <li
        v-for="item in requirements"
        :key="item.label"
        class="flex items-center gap-2.5 border-b border-line-soft py-3 text-adm-base last:border-0"
      >
        <!--
          Círculo de color, no solo el icono: el diseño hace que el
          requisito incumplido se vea antes de leer la fila.
        -->
        <span
          class="inline-flex size-[1.375rem] shrink-0 items-center justify-center rounded-pill"
          :class="item.ok ? 'bg-success-soft' : 'bg-danger-soft'"
        >
          <HeroCore
            :path="item.ok ? mdiCheckCircleOutline : mdiCloseCircleOutline"
            class="size-3.5"
            :class="item.ok ? 'text-success-DEFAULT' : 'text-danger-DEFAULT'"
          />
        </span>
        <span class="text-secondary-900">{{ item.label }}</span>
        <span class="ml-auto flex items-center gap-2">
          <span v-if="item.detail" class="text-adm-sm text-secondary-400">
            {{ item.detail }}
          </span>
          <AulaPill :tone="item.ok ? 'success' : 'danger'" size="sm">
            {{ item.ok ? "Cumple" : "Falta" }}
          </AulaPill>
        </span>
      </li>
    </ul>

    <p
      class="mt-4 border-t border-line-soft pt-4 text-adm-sm text-secondary-400"
    >
      Resuelve los puntos pendientes para habilitar el cierre.
    </p>
  </AulaCard>
</template>
