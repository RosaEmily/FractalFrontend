<script lang="ts">
const PATHS = {
  go: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  x: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  ok: "M5 12.5l5 5L19 7",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3",
  shield: "M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6zM8 12l3 3 5-6",
  clock: "M12 3a9 9 0 1 0 .1 0zM12 7v5l3.500 2",
  alert: "M12 3.500L2.800 19.500h18.400zM12 10v4.500M12 17.400v.1",
  card: "M3 6h18v13H3zM3 10h18M7 15h3",
  user: "M12 4a4 4 0 1 0 .1 0zM4 21c0-5 3.500-7 8-7s8 2 8 7",
  cart: "M3 4h3l2.500 11h10L21 7H7M9.500 20a1 1 0 1 0 .1 0M17.500 20a1 1 0 1 0 .1 0",
  chat: "M4 20l1.3-4A8 8 0 1 1 8.500 19z",
  re: "M20 5v6h-6M20 11A8 8 0 1 0 18 17",
};
export type CkIconName = keyof typeof PATHS;
</script>

<script setup lang="ts">
defineProps<{ name: CkIconName }>();
</script>

<template>
  <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path :d="PATHS[name]" /></svg>
</template>
