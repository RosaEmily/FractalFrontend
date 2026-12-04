<script setup lang="ts">
import { Toast } from "primevue";
import { useToastStore } from "@/shared/stores/useToastStore";
import { computed } from "vue";
const toastStore = useToastStore();
const toastOptions = computed(() => toastStore.toastOptions);
</script>
<template>
  <Toast :position="toastOptions.position" :group="toastOptions.group" />
</template>
