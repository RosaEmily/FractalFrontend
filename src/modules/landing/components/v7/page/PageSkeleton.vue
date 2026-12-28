<script setup lang="ts">
import './page.css'

withDefaults(
  defineProps<{ variant?: 'page' | 'cards' | 'rows' | 'lines' | 'filters'; count?: number }>(),
  { variant: 'lines', count: 3 },
)
</script>

<template>
  <div v-if="variant === 'page'" class="pg-sk-page" role="status" aria-label="Cargando">
    <div class="pg-head solo" aria-hidden="true">
      <div class="wrap"><div><i class="hv-sk" /><i class="hv-sk" /></div></div>
    </div>
    <div class="wrap pg-main solo" aria-hidden="true">
      <div class="pg-sk-grid">
        <div v-for="n in count" :key="n" class="pg-sk-card"><i class="hv-sk" /><div><i class="hv-sk" /><i class="hv-sk" /><i class="hv-sk" /></div></div>
      </div>
    </div>
  </div>
  <div v-else :class="variant === 'cards' ? 'pg-sk-grid' : `pg-sk-${variant}`" role="status" aria-label="Cargando">
    <template v-if="variant === 'cards'">
      <div v-for="n in count" :key="n" class="pg-sk-card" aria-hidden="true"><i class="hv-sk" /><div><i class="hv-sk" /><i class="hv-sk" /><i class="hv-sk" /></div></div>
    </template>
    <template v-else-if="variant === 'filters'">
      <div v-for="n in count" :key="n" aria-hidden="true"><i class="hv-sk" /><i class="hv-sk" /><i class="hv-sk" /></div>
    </template>
    <template v-else>
      <i v-for="n in count" :key="n" class="hv-sk" aria-hidden="true" />
    </template>
  </div>
</template>
