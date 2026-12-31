<script setup lang="ts">
/**
 * Marco de una página v7: cabecera y pie del sitio y raíz `.hv7` (tokens y
 * estilos comunes).
 */
import LandingLayout from '../../../layouts/LandingLayout.vue'
import './page.css'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <LandingLayout>
    <div class="hv7 pg-root" v-bind="$attrs">
      <slot />
    </div>
  </LandingLayout>
</template>
