<script setup lang="ts">
/**
 * Marco de una página v7: cabecera y pie del sitio, raíz `.hv7` (tokens y
 * estilos comunes) y entrada al hacer scroll para los `.rv`.
 */
import { ref } from 'vue'
import LandingLayout from '../../../layouts/LandingLayout.vue'
import { useReveal } from '../../../composables/useReveal'
import './page.css'

defineOptions({ inheritAttrs: false })

const root = ref<HTMLElement | null>(null)
useReveal(root)
</script>

<template>
  <LandingLayout>
    <div ref="root" class="hv7 pg-root" v-bind="$attrs">
      <slot />
    </div>
  </LandingLayout>
</template>
