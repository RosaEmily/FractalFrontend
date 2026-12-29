<script setup lang="ts">
/** Qué muestra la verificación. En la vista de resultado el CSS deja solo la ayuda. */
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="vf-privacy">
    <p class="vf-see">Al verificar verás</p>
    <ul>
      <li>Nombre del titular</li>
      <li>Curso o línea de carrera</li>
      <li>Fecha de emisión</li>
      <li>Si sigue vigente</li>
    </ul>
    <p class="vf-help">Por privacidad, del apellido solo mostramos la inicial. <RouterLink to="/contact">¿Algo no coincide?</RouterLink></p>
  </div>
</template>
