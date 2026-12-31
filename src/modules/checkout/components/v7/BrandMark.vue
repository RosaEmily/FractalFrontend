<script setup lang="ts">
import { computed } from "vue";

/* Marcas de texto, no los logotipos oficiales (mismos colores que `PayMark`). */
const props = defineProps<{ name: string }>();

const MARKS: Record<string, [bg: string, fg: string, text: string]> = {
  niubiz: ["#ed1c24", "#fff", "niubiz"],
  izipay: ["#0a2540", "#9ed54b", "izipay"],
  alignet: ["#1b3c8c", "#fff", "Alignet"],
  yape: ["#742384", "#fff", "yape"],
  plin: ["#0a1a4a", "#1fd3d8", "plin"],
  visa: ["#1a1f71", "#fff", "VISA"],
  amex: ["#016fd0", "#fff", "AMEX"],
  diners: ["#0079be", "#fff", "Diners"],
};
const key = computed(() => props.name.toLowerCase());
const mark = computed(() => (Object.keys(MARKS).includes(key.value) ? MARKS[key.value] : null));
</script>

<template>
  <span v-if="key === 'mastercard'" class="mc" role="img" aria-label="Mastercard"><i /><i /></span>
  <span v-else-if="mark" class="mk" :style="{ background: mark[0], color: mark[1] }">{{ mark[2] }}</span>
</template>
