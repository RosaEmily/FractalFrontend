<script setup lang="ts">
/**
 * Selector de calificación 0.5–5 con medias estrellas: clic en la mitad
 * izquierda de la estrella `n` = `n - 0.5`, en la derecha = `n`.
 */
const rating = defineModel<number>({ required: true });

const STAR =
  "M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z";

const set = (value: number) => {
  rating.value = Math.max(0.5, Math.min(5, value));
};
</script>

<template>
  <div class="flex gap-1.5" role="radiogroup" aria-label="Calificación">
    <span v-for="n in 5" :key="n" class="relative inline-flex size-10">
      <svg viewBox="0 0 24 24" class="absolute inset-0 size-full">
        <path :d="STAR" class="fill-line" />
      </svg>
      <span
        class="absolute inset-0 overflow-hidden"
        :style="{
          width: `${Math.max(0, Math.min(1, rating - (n - 1))) * 100}%`,
        }"
      >
        <svg viewBox="0 0 24 24" class="size-10">
          <path :d="STAR" class="fill-amber-DEFAULT" />
        </svg>
      </span>
      <button
        type="button"
        class="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
        :aria-label="`${n - 0.5} estrellas`"
        @click="set(n - 0.5)"
      />
      <button
        type="button"
        class="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
        :aria-label="`${n} estrellas`"
        @click="set(n)"
      />
    </span>
  </div>
</template>
