<script setup lang="ts">
/** Contador de la matrícula que cierra primero. Sin `name` es el esqueleto. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps<{ name?: string; remaining?: number }>()

const clock = computed(() => {
  const t = Math.max(0, props.remaining ?? 0)
  return ([[t / 864e5, 'd'], [t / 36e5 % 24, 'h'], [t / 6e4 % 60, 'm'], [t / 1e3 % 60, 's']] as const)
    .map(([value, unit]) => ({ unit, value: String(Math.floor(value)).padStart(2, '0') }))
})
</script>

<template>
  <div class="dock" :class="{ sk: !name }" :inert="!name">
    <div class="closing">
      <p><i class="pulse" />La matrícula de <b :title="name">{{ name }}</b> cierra en</p>
      <div class="clock">
        <template v-if="name"><span v-for="part in clock" :key="part.unit"><b>{{ part.value }}</b>{{ part.unit }}</span></template>
      </div>
      <RouterLink v-if="name" class="btn" to="/contact">Reservar mi cupo</RouterLink>
      <span v-else class="btn">Reservar mi cupo</span>
    </div>
  </div>
</template>
