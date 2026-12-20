<script setup lang="ts">
import { HeroCore } from "@/shared/components";

/**
 * Sección de un formulario largo: una tarjeta con cabecera propia (icono,
 * título y descripción) y sus campos debajo, para que se vea qué grupo es cada
 * cosa y no una sola columna continua de inputs.
 */
defineProps<{ title: string; description?: string; icon?: string }>();
</script>

<template>
  <section class="overflow-hidden rounded-adm-lg border border-line bg-surface-paper">
    <header
      class="flex items-center gap-3 border-b border-line-soft bg-surface-sand px-5 py-3.5"
    >
      <span
        v-if="icon"
        class="inline-flex size-9 shrink-0 items-center justify-center rounded-adm-md bg-surface-paper text-primary-600 shadow-sm"
      >
        <HeroCore :path="icon" class="size-5" />
      </span>
      <div class="min-w-0">
        <h3 class="font-display text-adm-md font-bold text-secondary-900">
          {{ title }}
        </h3>
        <p v-if="description" class="mt-0.5 text-adm-sm text-secondary-500">
          {{ description }}
        </p>
      </div>
    </header>
    <div class="space-y-4 p-5">
      <slot />
    </div>
  </section>
</template>
