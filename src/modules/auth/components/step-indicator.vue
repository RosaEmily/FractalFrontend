<script lang="ts" setup>
import { mdiCheck } from "@mdi/js";
import { HeroCore } from "@/shared/components";

/** Indicador de pasos: los hechos con check, el actual resaltado, los demás atenuados. */
defineProps<{ steps: string[]; current: number }>();
</script>

<template>
  <ol class="flex items-center gap-2" aria-label="Pasos">
    <li
      v-for="(label, index) in steps"
      :key="label"
      class="flex items-center gap-2"
      :class="index < steps.length - 1 ? 'flex-1' : 'flex-none'"
    >
      <span
        class="inline-flex size-7 shrink-0 items-center justify-center rounded-pill text-adm-sm font-bold"
        :class="
          index < current
            ? 'bg-success-DEFAULT text-white'
            : index === current
              ? 'bg-primary-500 text-white'
              : 'bg-line text-secondary-400'
        "
        :aria-current="index === current ? 'step' : undefined"
      >
        <HeroCore v-if="index < current" :path="mdiCheck" class="size-3.5" />
        <template v-else>{{ index + 1 }}</template>
      </span>
      <span
        class="text-adm-sm font-semibold"
        :class="
          index === current
            ? 'text-secondary-900'
            : 'text-secondary-400 max-sm:hidden'
        "
      >
        {{ label }}
      </span>
      <span
        v-if="index < steps.length - 1"
        class="h-0.5 flex-1 rounded-pill"
        :class="index < current ? 'bg-success-DEFAULT' : 'bg-line'"
        aria-hidden="true"
      />
    </li>
  </ol>
</template>
