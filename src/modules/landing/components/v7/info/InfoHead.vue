<script setup lang="ts">
/** Cabecera de una página informativa: título y el logo animado. */
import InfoArt from './InfoArt.vue'
import './info.css'

defineProps<{ long?: boolean }>()
</script>

<template>
  <section class="pg-head nf-head" :class="{ long }">
    <div class="wrap">
      <div class="nf-in">
        <div class="pg-intro"><slot /></div>
        <InfoArt />
      </div>
    </div>
  </section>
</template>
