<script setup lang="ts">
/**
 * Pantalla de guardado de la foto: la imagen en círculo con un anillo que gira
 * y un texto de estado, sobre un velo que cubre a su contenedor. Mientras se
 * muestra, el contenedor no recibe clics.
 */
defineProps<{
  /** Foto a mostrar dentro del círculo; sin ella, solo el anillo. */
  photo: string | null;
  label: string;
}>();
</script>

<template>
  <div class="photo-saving" role="status" aria-live="polite">
    <span class="photo-saving__ring">
      <img v-if="photo" :src="photo" alt="" class="photo-saving__img" />
    </span>
    <p class="photo-saving__label">{{ label }}</p>
  </div>
</template>

<style scoped src="./aula-profile-photo-saving.css"></style>
